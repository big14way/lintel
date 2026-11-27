use anchor_lang::prelude::*;

pub const MAX_STAGES: usize = 8;
pub const PROJECT_SEED: &[u8] = b"project";

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace, Debug)]
pub enum ProjectStatus {
    Active,
    Completed,
    Reclaimed,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace, Debug)]
pub enum StageStatus {
    /// Waiting for the builder to submit evidence.
    Pending,
    /// Evidence submitted, waiting for the AI check and the inspector.
    Submitted,
    /// Inspector or funder sent the evidence back; builder may resubmit.
    Rejected,
    /// Funds for this stage were paid to the builder.
    Released,
    /// Funds for this stage went back to the funder.
    Refunded,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq, InitSpace, Debug)]
pub enum AiVerdict {
    /// No check recorded for the current evidence.
    None,
    /// The evidence looks like genuine new progress for this stage.
    Pass,
    /// The evidence looks reused, stock, edited or unrelated to the stage.
    Flagged,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, InitSpace, Debug)]
pub struct Stage {
    /// Token amount (base units) locked for this stage.
    pub amount: u64,
    /// Unix time by which this stage must be released, or the funder may reclaim.
    pub deadline: i64,
    pub status: StageStatus,
    /// sha256 of the evidence bundle (photos + manifest) the builder submitted.
    pub evidence_hash: [u8; 32],
    pub submitted_at: i64,
    pub ai_verdict: AiVerdict,
    /// sha256 of the AI report stored off-chain, so anyone can check it was not edited.
    pub ai_report_hash: [u8; 32],
    /// How many times evidence was submitted for this stage.
    pub attempts: u8,
    pub settled_at: i64,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, Debug)]
pub struct StageInput {
    pub amount: u64,
    pub deadline: i64,
}

#[account]
#[derive(InitSpace)]
pub struct Project {
    pub funder: Pubkey,
    pub builder: Pubkey,
    pub inspector: Pubkey,
    /// Key of the AI checking service allowed to record verdicts on this project.
    pub attestor: Pubkey,
    pub mint: Pubkey,
    pub project_id: u64,
    /// sha256 of the off-chain project brief (title, address, plan, stage descriptions).
    pub metadata_hash: [u8; 32],
    pub total: u64,
    pub released: u64,
    pub refunded: u64,
    pub current_stage: u8,
    pub status: ProjectStatus,
    pub created_at: i64,
    pub bump: u8,
    #[max_len(MAX_STAGES)]
    pub stages: Vec<Stage>,
}
