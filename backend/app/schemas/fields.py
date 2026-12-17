from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, JsonValue

from ..models import FieldType, ScoutingType, StatType


class FieldChoiceResponse(BaseModel):
    uuid: UUID
    name: str
    simple_name: str
    created_at: datetime

class FieldOptionsResponse(BaseModel):
    uuid: UUID
    choices: list[FieldChoiceResponse] | None = None
    default: int | None = None
    minimum: int | None = None
    maximum: int | None = None
    created_at: datetime

class MatchScoutingField(BaseModel):
    season_uuid: UUID | None = None
    organization_uuid: UUID | None = None
    parent_uuid: UUID | None = None
    name: str
    description: str | None = None
    scouting_type: Literal[ScoutingType.MATCH]
    field_type: FieldType
    stat_type: StatType | None = None
    game_piece_uuid: UUID | None = None
    required: bool
    options: FieldOptionsResponse | None = None
    order: int
    archived: bool

class MatchScoutingFieldResponse(MatchScoutingField):
    uuid: UUID
    created_at: datetime

class MatchScoutingFieldRequest(MatchScoutingField):
    pass

class PitScoutingField(BaseModel):
    season_uuid: UUID | None = None
    organization_uuid: UUID | None = None
    name: str
    description: str | None = None
    scouting_type: Literal[ScoutingType.PIT]
    field_type: FieldType
    required: bool
    options: FieldOptionsResponse | None = None
    order: int
    archived: bool

class PitScoutingFieldResponse(PitScoutingField):
    uuid: UUID
    created_at: datetime

class PitScoutingFieldRequest(PitScoutingField):
    pass

class ScoutingFieldPresetResponse(BaseModel):
    name: str
    preset: JsonValue