use anchor_lang::prelude::*;

#[error_code]
pub enum LintelError {
    #[msg("A project needs between 1 and 8 stages")]
    BadStageCount,
    #[msg("Every stage needs an amount above zero")]
    ZeroAmount,
    #[msg("Stage deadlines must be in the future and in order")]
    BadDeadline,
    #[msg("Funder, builder and inspector must be three different keys")]
    RolesOverlap,
    #[msg("Amount overflow")]
    Overflow,
    #[msg("This project is no longer active")]
    NotActive,
    #[msg("Only the current stage can be worked on")]
    NotCurrentStage,
    #[msg("This stage is not waiting for evidence")]
    NotAwaitingEvidence,
    #[msg("This stage has no evidence waiting for review")]
    NotSubmitted,
    #[msg("The stage deadline has passed")]
    DeadlinePassed,
    #[msg("The stage deadline has not passed yet")]
    DeadlineNotPassed,
    #[msg("The AI check has not passed for this evidence")]
    AiNotPassed,
    #[msg("The verdict does not match the evidence currently on chain")]
    EvidenceMismatch,
    #[msg("Verdict must be Pass or Flagged")]
    BadVerdict,
    #[msg("Signer is not allowed to do this")]
    Unauthorized,
}
