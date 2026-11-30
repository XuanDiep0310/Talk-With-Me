"""Add mid-lesson resume state columns to user_scenario_progress.

Revision ID: 0018_scenario_resume
Revises: 0017_fix_profile_ts
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0018_scenario_resume"
down_revision: str | None = "0017_fix_profile_ts"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "user_scenario_progress",
        sa.Column("current_stage", sa.String(length=30), server_default="overview", nullable=False),
    )
    op.add_column(
        "user_scenario_progress",
        sa.Column("current_chunk_index", sa.Integer(), server_default="0", nullable=False),
    )
    op.add_column(
        "user_scenario_progress",
        sa.Column(
            "current_phase", sa.String(length=30), server_default="mcq_vi_to_en", nullable=False
        ),
    )


def downgrade() -> None:
    op.drop_column("user_scenario_progress", "current_phase")
    op.drop_column("user_scenario_progress", "current_chunk_index")
    op.drop_column("user_scenario_progress", "current_stage")
