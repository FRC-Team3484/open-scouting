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

    export type NestableScoutingField = ScoutingField & { fields: NestableScoutingField[] }
</script>
<script lang="ts">
	import type { FieldOptionsResponse, MatchScoutingFieldRequest, MatchScoutingFieldResponse, PitScoutingFieldRequest, PitScoutingFieldResponse } from "#lib/api/model/index.ts";
	import { getSeasonFieldsFieldsSeasonSeasonUuidScoutingTypeGet, reorderFieldsFieldsReorderPatch } from "#lib/api/scouting-fields/scouting-fields.ts";
	import { db, type MatchScoutingField, type PitScoutingField, type ScoutingField, type ScoutingFieldOptions, type Season } from "#lib/utils/db.ts";
	import { onMount } from "svelte";
	import StringField from "./StringField.svelte";
	import LargeNumberField from "./LargeNumberField.svelte";
	import SmallNumberField from "./SmallNumberField.svelte";
	import CoarseSmallNumberField from "./CoarseSmallNumberField.svelte";
	import BooleanField from "./BooleanField.svelte";
	import ChoiceField from "./ChoiceField.svelte";
	import MultipleChoiceField from "./MultipleChoiceField.svelte";
	import Section from "./Section.svelte";
	import { dragHandleZone } from "svelte-dnd-action";
    import * as Card from "#lib/components/ui/card/index.ts";
	import { toast } from "svelte-sonner";
	import type { AddFieldOptions } from "#lib/components/admin/scouting_fields/AddFieldDialog.svelte";
	import AddFieldDialog from "#lib/components/admin/scouting_fields/AddFieldDialog.svelte";
	import FieldRenderer from "./FieldRenderer.svelte";

    $inspect(fields)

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

    let fields: NestableScoutingField[] = $state([]);

    let addFieldOptions: AddFieldOptions = $state({
        open: true,
        season: null,
        organization_uuid: null,
        parent_uuid: null,
        scouting_type: scoutingType
    });

    /**
     * Get season from a uuid
    */
    async function getSeason(seasonUuid: string | null): Promise<Season | null> {
        if (!seasonUuid) { return null; }

        return await db.season.get(seasonUuid).then((season) => {
            if (season) {
                return season;
            } else {
                return null;
            }
        });
    }

    /**
     * Converts server fields to client fields
     * @param fields
     */
    function convertServerFieldToClient(fields: (MatchScoutingFieldResponse | PitScoutingFieldResponse)[]): ScoutingField[] {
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
                    created_at: new Date(field.created_at),
                    fetch_time: null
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
                created_at: new Date(field.created_at),
                fetch_time: null
            };
        });
    }

    /**
     * Custom type guard for determining if fields are of MatchScoutingField
     * @param fields
     */
    function isMatchScoutingFields(fields: ScoutingField[]): fields is MatchScoutingField[] {
        return fields[0]?.scouting_type === "match";
    }

    /**
     * Converts client fields to server fields
     * @param fields
    */
    function convertClientFieldToServer(fields: ScoutingField[]): MatchScoutingFieldRequest[] | PitScoutingFieldRequest[] {
        if (isMatchScoutingFields(fields)) {
            return fields.map((field): MatchScoutingFieldRequest => {
                return {
                    uuid: field.uuid,
                    season_uuid: field.season_uuid,
                    organization_uuid: field.organization_uuid,
                    parent_uuid: field.parent_uuid,
                    name: field.name,
                    description: field.description,
                    scouting_type: "match",
                    field_type: field.field_type,
                    game_piece_uuid: field.game_piece_uuid,
                    required: field.required,
                    options: field.options as unknown as FieldOptionsResponse | null,
                    order: field.order,
                    archived: field.archived
                } as MatchScoutingFieldRequest;
            });
        } else {
            return fields.map((field): PitScoutingFieldRequest => {
                return {
                    uuid: field.uuid,
                    season_uuid: field.season_uuid,
                    organization_uuid: field.organization_uuid,
                    name: field.name,
                    description: field.description,
                    scouting_type: "pit",
                    field_type: field.field_type,
                    required: field.required,
                    options: field.options as unknown as FieldOptionsResponse | null,
                    order: field.order,
                    archived: field.archived
                } as PitScoutingFieldRequest;
            });
        }
    }

    /**
     * Converts flat list of fields to a nested list, where each field has a list of its children. They are ordered in this list by order.
     * @param fields
     */
    function convertFieldsToNested(fields: ScoutingField[]): NestableScoutingField[] {
        const nodeMap = new Map<string, NestableScoutingField>();
        fields.forEach((field) => {
            nodeMap.set(field.uuid, { ...field, fields: [] });
        });

        const rootFields: NestableScoutingField[] = [];

        fields.forEach((field) => {
            const node = nodeMap.get(field.uuid)!;

            if (field.scouting_type === "match" && field.parent_uuid && nodeMap.has(field.parent_uuid)) {
                nodeMap.get(field.parent_uuid)!.fields.push(node);
            } else {
                rootFields.push(node);
            }
        });

        const sortByOrder = (nodes: NestableScoutingField[]): NestableScoutingField[] => {
            nodes.sort((a, b) => a.order - b.order);
            nodes.forEach((node) => {
                if (node.fields.length > 0) {
                    sortByOrder(node.fields);
                }
            });
            return nodes;
        };

        return sortByOrder(rootFields);
    }

    /**
     * Convert a nested list of fields to a flat list, where each child field is placed after its parent, if they were placed in order.
     * @param fields
     */
    function convertNestedFieldsToFlat(fields: NestableScoutingField[]): ScoutingField[] {
        const sortedFields = [...fields].sort((a, b) => a.order - b.order);

        return sortedFields.reduce((acc, field) => {
            const { fields: childFields, ...flatField } = field;

            acc.push(flatField);

            if (childFields && childFields.length > 0) {
                acc.push(...convertNestedFieldsToFlat(childFields));
            }

            return acc;
        }, [] as ScoutingField[]);
    }

    /**
     * Handler for when a drag item is being hovered over a drop area
     * 
     * @param e Drag and drop event
     */
    function handleDndConsider(e: Event) {
        fields = e.detail.items;
    }

    /**
     * Handler for when a drag item has been released into a drop area
     * 
     * @param e Drag and drop event
     */
    async function handleDndFinalize(e: Event) {
        fields = normalizeOrders(e.detail.items);
        // await updateOrders();
    }

    /**
	 * Given a list of fields, adjust their internal orders to match their position in the list
	 * 
	 * @param fields The fields to normalize
	 */
	function normalizeOrders(fields: NestableScoutingField[]): NestableScoutingField[] {
        return fields.map((item, index) => ({
            ...item,
            order: index,
            fields: Array.isArray(item.fields)
                ? normalizeOrders(item.fields)
                : item.fields
        }));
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

    async function getStructure() {
        fields = convertFieldsToNested(await getFields());
    }

    async function updateOrders() {
        await reorderFieldsFieldsReorderPatch(convertClientFieldToServer(convertNestedFieldsToFlat(fields))).then((response) => {
            if (response.status == 200) {
                toast.success("Order updated")
            }
        })
    }

    onMount(async () => {
        await getStructure();
        console.log(convertNestedFieldsToFlat(fields));
    });

    $effect(() => {
        if (context.seasonUuid || context.organizationUuid) {
            getStructure();

            if (context.seasonUuid) {
                getSeason(context.seasonUuid).then((season) => {
                    addFieldOptions.season = season;
                });
            }

            if (context.organizationUuid) {
                addFieldOptions.organization_uuid = context.organizationUuid;
            }
        }
    })
</script>

{#snippet fieldsBlock()}
    {#each fields as field (field.uuid)}
        <FieldRenderer field={field} fields={fields} editable={true} getStructure={getStructure} updateOrders={updateOrders} />
    {/each}

    {#if fields.length == 0}
        <Card.Root>
            <Card.Content>
                <p>No fields found</p>
            </Card.Content>
        </Card.Root>
    {/if}
{/snippet}

{#if mode == "edit"}
    <div class="flex flex-col gap-2" use:dragHandleZone={{items: fields, flipDurationMs: 100, dropTargetStyle: {outline: 'var(--primary) dashed 2px', borderRadius: 'var(--radius)'}}} onconsider={handleDndConsider} onfinalize={handleDndFinalize}>
        {@render fieldsBlock()}
    </div>
{:else}
    <div class="flex flex-col gap-2">
        {@render fieldsBlock()}
    </div>
{/if}

<AddFieldDialog open={addFieldOptions.open} season={addFieldOptions.season} organization_uuid={addFieldOptions.organization_uuid} parent_uuid={addFieldOptions.parent_uuid} scouting_type={addFieldOptions.scouting_type} />