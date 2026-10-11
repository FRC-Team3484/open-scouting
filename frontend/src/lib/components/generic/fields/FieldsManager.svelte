<!-- 
@component
Unified component for editing, scouting, and previewing match and pit scouting fields.

Props:
    - `scoutingType` (`'match' | 'pit'`) - The scouting type to display fields for
    - `mode` (`'edit' | 'scout' | 'preview'`) - The mode to display fields in
    - `context` (`FieldManagerContext`) - If season or organization fields should be displayed
-->
<script lang="ts" module>
    interface FieldManagerContextSeason {
        seasonUuid: string
        organizationUuid: null
    }
    interface FieldManagerContextOrganization {
        seasonUuid: null
        organizationUuid: string
    }
    export type FieldManagerContext = FieldManagerContextSeason | FieldManagerContextOrganization
</script>
<script lang="ts">
	import type { MatchScoutingFieldResponse, PitScoutingFieldResponse } from "$lib/api/model";
	import { getSeasonFieldsFieldsSeasonSeasonUuidScoutingTypeGet } from "$lib/api/scouting-fields/scouting-fields";
	import { db, type MatchScoutingField, type PitScoutingField, type ScoutingField, type ScoutingFieldOptions } from "$lib/utils/db";
	import { onMount } from "svelte";

    interface MatchScoutingProps {
        scoutingType: 'match'
        mode: 'edit' | 'scout' | 'preview'
        context: FieldManagerContext
    }
    interface PitScoutingProps {
        scoutingType: 'pit'
        mode: 'edit' | 'preview'
        context: FieldManagerContext
    }
    let { scoutingType, mode, context }: MatchScoutingProps | PitScoutingProps = $props();

    let fields: ScoutingField[] = $state([]);

    /**
     * Converts server fields to client fields
     * @param fields
     */
    function convertServerFieldToClient(
        fields: (MatchScoutingFieldResponse | PitScoutingFieldResponse)[]
        ): ScoutingField[] {
        return fields.map((field): ScoutingField => {
            if (field.scouting_type === 'match') {
                return {
                    uuid: field.uuid,
                    season_uuid: field.season_uuid,
                    organization_uuid: field.organization_uuid,
                    parent_uuid: field.parent_uuid,
                    name: field.name,
                    description: field.description,
                    scouting_type: 'match',
                    field_type: field.field_type as MatchScoutingField['field_type'],
                    stat_type: (field.stat_type ?? 'other') as MatchScoutingField['stat_type'],
                    game_piece_uuid: field.game_piece_uuid,
                    required: field.required,
                    options: field.options as unknown as ScoutingFieldOptions | null,
                    order: field.order,
                    archived: field.archived,
                };
            }

            return {
                uuid: field.uuid,
                season_uuid: field.season_uuid,
                organization_uuid: field.organization_uuid,
                name: field.name,
                description: field.description,
                scouting_type: 'pit',
                field_type: field.field_type as PitScoutingField['field_type'],
                required: field.required,
                options: field.options as unknown as ScoutingFieldOptions | null,
                order: field.order,
                archived: field.archived,
            };
        });
    }

    /**
     * Get the fields from the local cache if previewing or scouting, or from the server if editing.
     * Fetches organization fields if the context is an organization, otherwise season fields.
     */
    async function getFields(): Promise<ScoutingField[]> {
        switch (mode) {
            case 'preview':
            case 'scout':
                return await db.fields.filter(
                    field => field.scouting_type === scoutingType && 
                    field.archived === false && 
                    field.season_uuid === context.seasonUuid && 
                    field.organization_uuid === context.organizationUuid
                ).toArray();
            case "edit":
                if (context.seasonUuid) {
                    const response = await getSeasonFieldsFieldsSeasonSeasonUuidScoutingTypeGet(context.seasonUuid, scoutingType);

                    if (response.status === 200) {
                        return convertServerFieldToClient(response.data);
                    }

                    console.warn("Failed to get season fields", response);
                    return [];

                } else {
                    // TODO: Implement a route for getting organization fields
                    console.warn("Organization fields not implemented yet");
                    return [];

                }
        }
    }

    onMount(async () => {
        fields = await getFields();
    });
</script>