//! Lintel: milestone escrow for people building a house back home from abroad.
//!
//! A funder locks stablecoins for a build, split into stages (foundation, walls,
//! lintel, roof, finishing). Money for a stage only moves to the builder when
//! the builder has posted evidence, the AI check has passed that exact evidence,
//! and an independent inspector signs. If a stage misses its deadline, the
//! funder takes back everything not yet paid. Nobody, including Lintel, can
//! move the money any other way.

pub mod error;
pub mod state;

use anchor_lang::prelude::*;
use anchor_spl::associated_token::AssociatedToken;
use anchor_spl::token_interface::{
    transfer_checked, Mint, TokenAccount, TokenInterface, TransferChecked,
};

pub use error::LintelError;
pub use state::*;

declare_id!("62hPTcWufHnMoCPPcspxV3agb26UfL4eqVUZYKvgLdXL");

#[program]
pub mod lintel {
    use super::*;

    /// Funder creates a build, sets its stages and locks the full budget in the vault.
    pub fn create_project(
        ctx: Context<CreateProject>,
        project_id: u64,
        metadata_hash: [u8; 32],
        stages: Vec<StageInput>,
    ) -> Result<()> {
        require!(
            !stages.is_empty() && stages.len() <= MAX_STAGES,
            LintelError::BadStageCount
        );
        let funder = ctx.accounts.funder.key();
        let builder = ctx.accounts.builder.key();
        let inspector = ctx.accounts.inspector.key();
        require!(
            funder != builder && funder != inspector && builder != inspector,
            LintelError::RolesOverlap
        );

        let now = Clock::get()?.unix_timestamp;
        let mut total: u64 = 0;
        let mut last_deadline = now;
        let mut list = Vec::with_capacity(stages.len());
        for s in stages.iter() {
            require!(s.amount > 0, LintelError::ZeroAmount);
            require!(s.deadline > last_deadline, LintelError::BadDeadline);
            last_deadline = s.deadline;
            total = total.checked_add(s.amount).ok_or(LintelError::Overflow)?;
            list.push(Stage {
                amount: s.amount,
                deadline: s.deadline,
                status: StageStatus::Pending,
                evidence_hash: [0; 32],
                submitted_at: 0,
                ai_verdict: AiVerdict::None,
                ai_report_hash: [0; 32],
                attempts: 0,
                settled_at: 0,
            });
        }

        let p = &mut ctx.accounts.project;
        p.funder = funder;
        p.builder = builder;
        p.inspector = inspector;
        p.attestor = ctx.accounts.attestor.key();
        p.mint = ctx.accounts.mint.key();
        p.project_id = project_id;
        p.metadata_hash = metadata_hash;
        p.total = total;
        p.released = 0;
        p.refunded = 0;
        p.current_stage = 0;
        p.status = ProjectStatus::Active;
        p.created_at = now;
        p.bump = ctx.bumps.project;
        p.stages = list;

        transfer_checked(
            CpiContext::new(
                ctx.accounts.token_program.key(),
                TransferChecked {
                    from: ctx.accounts.funder_ata.to_account_info(),
                    mint: ctx.accounts.mint.to_account_info(),
                    to: ctx.accounts.vault.to_account_info(),
                    authority: ctx.accounts.funder.to_account_info(),
                },
            ),
            total,
            ctx.accounts.mint.decimals,
        )?;

        emit!(ProjectCreated {
            project: ctx.accounts.project.key(),
            funder,
            builder,
            inspector,
            total,
            stages: ctx.accounts.project.stages.len() as u8,
        });
        Ok(())
    }

    /// Builder posts the fingerprint of the evidence for the current stage.
    pub fn submit_evidence(
        ctx: Context<SubmitEvidence>,
        stage_index: u8,
        evidence_hash: [u8; 32],
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let p = &mut ctx.accounts.project;
        require!(p.status == ProjectStatus::Active, LintelError::NotActive);
        require!(stage_index == p.current_stage, LintelError::NotCurrentStage);
        let stage = &mut p.stages[stage_index as usize];
        require!(
            matches!(stage.status, StageStatus::Pending | StageStatus::Rejected),
            LintelError::NotAwaitingEvidence
        );
        require!(now <= stage.deadline, LintelError::DeadlinePassed);

        stage.status = StageStatus::Submitted;
        stage.evidence_hash = evidence_hash;
        stage.submitted_at = now;
        stage.ai_verdict = AiVerdict::None;
        stage.ai_report_hash = [0; 32];
        stage.attempts = stage.attempts.saturating_add(1);
        let attempt = stage.attempts;

        emit!(EvidenceSubmitted {
            project: p.key(),
            stage: stage_index,
            evidence_hash,
            attempt,
        });
        Ok(())
    }

    /// The AI checking service records its verdict on the exact evidence it checked.
    pub fn record_ai_check(
        ctx: Context<RecordAiCheck>,
        stage_index: u8,
        evidence_hash: [u8; 32],
        verdict: AiVerdict,
        report_hash: [u8; 32],
    ) -> Result<()> {
        require!(verdict != AiVerdict::None, LintelError::BadVerdict);
        let p = &mut ctx.accounts.project;
        require!(p.status == ProjectStatus::Active, LintelError::NotActive);
        require!(stage_index == p.current_stage, LintelError::NotCurrentStage);
        let stage = &mut p.stages[stage_index as usize];
        require!(stage.status == StageStatus::Submitted, LintelError::NotSubmitted);
        require!(
            stage.evidence_hash == evidence_hash,
            LintelError::EvidenceMismatch
        );
        stage.ai_verdict = verdict;
        stage.ai_report_hash = report_hash;

        emit!(AiChecked {
            project: p.key(),
            stage: stage_index,
            verdict,
            report_hash,
        });
        Ok(())
    }

    /// Inspector approves the stage. Only possible once the AI check has passed.
    pub fn approve_stage(ctx: Context<ReleaseStage>, stage_index: u8) -> Result<()> {
        let p = &ctx.accounts.project;
        require_keys_eq!(
            ctx.accounts.authority.key(),
            p.inspector,
            LintelError::Unauthorized
        );
        let stage = p
            .stages
            .get(stage_index as usize)
            .ok_or(LintelError::NotCurrentStage)?;
        require!(stage.ai_verdict == AiVerdict::Pass, LintelError::AiNotPassed);
        release(ctx, stage_index, false)
    }

    /// Funder releases the stage themselves, whatever the AI said (it is their money).
    pub fn funder_release(ctx: Context<ReleaseStage>, stage_index: u8) -> Result<()> {
        require_keys_eq!(
            ctx.accounts.authority.key(),
            ctx.accounts.project.funder,
            LintelError::Unauthorized
        );
        release(ctx, stage_index, true)
    }

    /// Inspector or funder sends the evidence back. The builder can resubmit before the deadline.
    pub fn reject_stage(
        ctx: Context<RejectStage>,
        stage_index: u8,
        reason_hash: [u8; 32],
    ) -> Result<()> {
        let who = ctx.accounts.authority.key();
        let p = &mut ctx.accounts.project;
        require!(
            who == p.inspector || who == p.funder,
            LintelError::Unauthorized
        );
        require!(p.status == ProjectStatus::Active, LintelError::NotActive);
        require!(stage_index == p.current_stage, LintelError::NotCurrentStage);
        let stage = &mut p.stages[stage_index as usize];
        require!(stage.status == StageStatus::Submitted, LintelError::NotSubmitted);
        stage.status = StageStatus::Rejected;

        emit!(StageRejected {
            project: p.key(),
            stage: stage_index,
            by: who,
            reason_hash,
        });
        Ok(())
    }

    /// After the current stage misses its deadline, the funder takes back everything unpaid.
    pub fn reclaim(ctx: Context<Reclaim>) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let (amount, funder, id, bump) = {
            let p = &ctx.accounts.project;
            require!(p.status == ProjectStatus::Active, LintelError::NotActive);
            let stage = &p.stages[p.current_stage as usize];
            require!(now > stage.deadline, LintelError::DeadlineNotPassed);
            let amount = p
                .total
                .checked_sub(p.released)
                .ok_or(LintelError::Overflow)?;
            (amount, p.funder, p.project_id, p.bump)
        };

        let id_bytes = id.to_le_bytes();
        let seeds: &[&[u8]] = &[PROJECT_SEED, funder.as_ref(), &id_bytes, &[bump]];
        transfer_checked(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.key(),
                TransferChecked {
                    from: ctx.accounts.vault.to_account_info(),
                    mint: ctx.accounts.mint.to_account_info(),
                    to: ctx.accounts.funder_ata.to_account_info(),
                    authority: ctx.accounts.project.to_account_info(),
                },
                &[seeds],
            ),
            amount,
            ctx.accounts.mint.decimals,
        )?;

        let p = &mut ctx.accounts.project;
        let from = p.current_stage as usize;
        for s in p.stages.iter_mut().skip(from) {
            s.status = StageStatus::Refunded;
            s.settled_at = now;
        }
        p.refunded = amount;
        p.status = ProjectStatus::Reclaimed;

        emit!(Reclaimed {
            project: p.key(),
            amount,
            from_stage: from as u8,
        });
        Ok(())
    }
}

fn release(ctx: Context<ReleaseStage>, stage_index: u8, by_funder: bool) -> Result<()> {
    let now = Clock::get()?.unix_timestamp;
    let (amount, funder, id, bump) = {
        let p = &ctx.accounts.project;
        require!(p.status == ProjectStatus::Active, LintelError::NotActive);
        require!(stage_index == p.current_stage, LintelError::NotCurrentStage);
        let stage = &p.stages[stage_index as usize];
        require!(stage.status == StageStatus::Submitted, LintelError::NotSubmitted);
        (stage.amount, p.funder, p.project_id, p.bump)
    };

    let id_bytes = id.to_le_bytes();
    let seeds: &[&[u8]] = &[PROJECT_SEED, funder.as_ref(), &id_bytes, &[bump]];
    transfer_checked(
        CpiContext::new_with_signer(
            ctx.accounts.token_program.key(),
            TransferChecked {
                from: ctx.accounts.vault.to_account_info(),
                mint: ctx.accounts.mint.to_account_info(),
                to: ctx.accounts.builder_ata.to_account_info(),
                authority: ctx.accounts.project.to_account_info(),
            },
            &[seeds],
        ),
        amount,
        ctx.accounts.mint.decimals,
    )?;

    let p = &mut ctx.accounts.project;
    let stage = &mut p.stages[stage_index as usize];
    stage.status = StageStatus::Released;
    stage.settled_at = now;
    p.released = p.released.checked_add(amount).ok_or(LintelError::Overflow)?;
    p.current_stage = p.current_stage.saturating_add(1);
    if p.current_stage as usize >= p.stages.len() {
        p.status = ProjectStatus::Completed;
    }

    emit!(StageReleased {
        project: p.key(),
        stage: stage_index,
        amount,
        by_funder,
        completed: p.status == ProjectStatus::Completed,
    });
    Ok(())
}

#[derive(Accounts)]
#[instruction(project_id: u64)]
pub struct CreateProject<'info> {
    #[account(mut)]
    pub funder: Signer<'info>,
    /// CHECK: only stored as the builder's key.
    pub builder: UncheckedAccount<'info>,
    /// CHECK: only stored as the inspector's key.
    pub inspector: UncheckedAccount<'info>,
    /// CHECK: only stored as the AI service's key.
    pub attestor: UncheckedAccount<'info>,
    #[account(
        init,
        payer = funder,
        space = 8 + Project::INIT_SPACE,
        seeds = [PROJECT_SEED, funder.key().as_ref(), &project_id.to_le_bytes()],
        bump
    )]
    pub project: Account<'info, Project>,
    pub mint: InterfaceAccount<'info, Mint>,
    #[account(
        mut,
        associated_token::mint = mint,
        associated_token::authority = funder,
        associated_token::token_program = token_program
    )]
    pub funder_ata: InterfaceAccount<'info, TokenAccount>,
    #[account(
        init,
        payer = funder,
        associated_token::mint = mint,
        associated_token::authority = project,
        associated_token::token_program = token_program
    )]
    pub vault: InterfaceAccount<'info, TokenAccount>,
    pub token_program: Interface<'info, TokenInterface>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct SubmitEvidence<'info> {
    pub builder: Signer<'info>,
    #[account(mut, has_one = builder @ LintelError::Unauthorized)]
    pub project: Account<'info, Project>,
}

#[derive(Accounts)]
pub struct RecordAiCheck<'info> {
    pub attestor: Signer<'info>,
    #[account(mut, has_one = attestor @ LintelError::Unauthorized)]
    pub project: Account<'info, Project>,
}

#[derive(Accounts)]
pub struct RejectStage<'info> {
    pub authority: Signer<'info>,
    #[account(mut)]
    pub project: Account<'info, Project>,
}

#[derive(Accounts)]
pub struct ReleaseStage<'info> {
    #[account(mut)]
    pub authority: Signer<'info>,
    #[account(mut, has_one = builder, has_one = mint)]
    pub project: Account<'info, Project>,
    /// CHECK: checked against project.builder by has_one.
    pub builder: UncheckedAccount<'info>,
    pub mint: InterfaceAccount<'info, Mint>,
    #[account(
        mut,
        associated_token::mint = mint,
        associated_token::authority = project,
        associated_token::token_program = token_program
    )]
    pub vault: InterfaceAccount<'info, TokenAccount>,
    #[account(
        init_if_needed,
        payer = authority,
        associated_token::mint = mint,
        associated_token::authority = builder,
        associated_token::token_program = token_program
    )]
    pub builder_ata: InterfaceAccount<'info, TokenAccount>,
    pub token_program: Interface<'info, TokenInterface>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Reclaim<'info> {
    #[account(mut)]
    pub funder: Signer<'info>,
    #[account(mut, has_one = funder @ LintelError::Unauthorized, has_one = mint)]
    pub project: Account<'info, Project>,
    pub mint: InterfaceAccount<'info, Mint>,
    #[account(
        mut,
        associated_token::mint = mint,
        associated_token::authority = project,
        associated_token::token_program = token_program
    )]
    pub vault: InterfaceAccount<'info, TokenAccount>,
    #[account(
        init_if_needed,
        payer = funder,
        associated_token::mint = mint,
        associated_token::authority = funder,
        associated_token::token_program = token_program
    )]
    pub funder_ata: InterfaceAccount<'info, TokenAccount>,
    pub token_program: Interface<'info, TokenInterface>,
    pub associated_token_program: Program<'info, AssociatedToken>,
    pub system_program: Program<'info, System>,
}

#[event]
pub struct ProjectCreated {
    pub project: Pubkey,
    pub funder: Pubkey,
    pub builder: Pubkey,
    pub inspector: Pubkey,
    pub total: u64,
    pub stages: u8,
}

#[event]
pub struct EvidenceSubmitted {
    pub project: Pubkey,
    pub stage: u8,
    pub evidence_hash: [u8; 32],
    pub attempt: u8,
}

#[event]
pub struct AiChecked {
    pub project: Pubkey,
    pub stage: u8,
    pub verdict: AiVerdict,
    pub report_hash: [u8; 32],
}

#[event]
pub struct StageReleased {
    pub project: Pubkey,
    pub stage: u8,
    pub amount: u64,
    pub by_funder: bool,
    pub completed: bool,
}

#[event]
pub struct StageRejected {
    pub project: Pubkey,
    pub stage: u8,
    pub by: Pubkey,
    pub reason_hash: [u8; 32],
}

#[event]
pub struct Reclaimed {
    pub project: Pubkey,
    pub amount: u64,
    pub from_stage: u8,
}
