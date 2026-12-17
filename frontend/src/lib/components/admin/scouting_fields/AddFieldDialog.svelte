<script lang="ts" module>
    export interface AddFieldOptions {
        open: boolean
        season: Season | null
        organization_uuid: string | null
        parent_uuid: string | null
        scouting_type: "match" | "pit"
    }
</script>

<script lang="ts">
	import type { MatchScoutingFieldRequest } from "#lib/api/model/matchScoutingFieldRequest.ts";
	import type { PitScoutingFieldRequest } from "#lib/api/model/pitScoutingFieldRequest.ts";

	import BaseDialog from "#lib/components/generic/dialogs/BaseDialog.svelte";
	import Input from "#lib/components/ui/input/input.svelte";
	import Separator from "#lib/components/ui/separator/separator.svelte";
    import * as Alert from "#lib/components/ui/alert/index.ts";

	import type { GamePiece, Season } from "#lib/utils/db.ts";
    import type { FieldType } from "#lib/api/model/fieldType.ts";
    import type { StatType } from "#lib/api/model/statType.ts";
	import Select from "#lib/components/generic/Select.svelte";
	import FieldRenderer from "#lib/components/generic/fields/FieldRenderer.svelte";
	import type { NestableScoutingField } from "#lib/components/generic/fields/FieldsManager.svelte";
	import GamePieceSelector from "#lib/components/generic/game_pieces/GamePieceSelector.svelte";
	import Button from "#lib/components/ui/button/button.svelte";

    
    let { open, season, organization_uuid = null, parent_uuid = null, scouting_type }: AddFieldOptions = $props();
    
    let scoutingFieldData: MatchScoutingFieldRequest | PitScoutingFieldRequest = $state({
        season_uuid: null,
        organization_uuid: null,
        parent_uuid: null,
        name: "",
        description: "",
        scouting_type: "match",
        field_type: "string",
        stat_type: null,
        game_piece_uuid: null,
        required: false,
        options: null,
        order: 0,
        archived: false
    });

    type ScoutingFieldType = { label: string, value: FieldType, description: string}
    let matchScoutingFieldTypes: ScoutingFieldType[] = [
        { label: "Section", value: "section", description: "A section to hold other sub fields" },
        { label: "String", value: "string", description: "A field for holding text" },
        { label: "Large Number", value: "large_number", description: "A field for holding large numbers, like team or match numbers" },
        { label: "Small Number", value: "small_number", description: "A field for holding small numbers, like the amount of time a piece was scored" },
        { label: "Coarse Small Number", value: "coarse_small_number", description: "A field for coarsely holding small numbers, with +/- 1, +/- 5 and +/- 10 buttons" },
        { label: "Boolean", value: "boolean", description: "A field for holding a true or false value" },
        { label: "Choice", value: "choice", description: "A field for selecting an item from a list of choices" },
        { label: "Multiple Choice", value: "multiple_choice", description: "A field for selecting one or more items from a list of choices" },
    ]
    let selectedMatchScoutingFieldType: ScoutingFieldType | undefined = $state(undefined);

    let pitScoutingFieldTypes: ScoutingFieldType[] = [
        { label: "String", value: "string", description: "A field for holding text" },
        { label: "Boolean", value: "boolean", description: "A field for holding a true or false value" },
        { label: "Choice", value: "choice", description: "A field for selecting an item from a list of choices" },
        { label: "Number", value: "number", description: "A field for holding a number" },
        { label: "Image", value: "image", description: "A field that allows for images to be uploaded" },
    ]
    let selectedPitScoutingFieldType: ScoutingFieldType | undefined = $state(undefined);

    type ScoutingStatType = { label: string, value: StatType, description: string}
    let numberStatTypes: ScoutingStatType[] = [
        { label: "Auton Score", value: "auton_score", description: "This field will represent a scored piece during the autonomous period" },
        { label: "Auton Miss", value: "auton_miss", description: "This field will represent a missed piece during the autonomous period" },
        { label: "Teleop Score", value: "teleop_score", description: "This field will represent a scored piece during the teleoperated period" },
        { label: "Teleop Miss", value: "teleop_miss", description: "This field will represent a missed piece during the teleoperated period" },
        { label: "Other", value: "other", description: "This field is some other kind of field, like text" },
        { label: "Ignore", value: "ignore", description: "Don't count this field as a specific type of stat" },
    ]
    let selectedNumberStatType: ScoutingStatType | undefined = $state(undefined);

    let capabilityStatTypes: ScoutingStatType[] = [
        { label: "Capability", value: "capability", description: "This field represents a specific capability of a robot" },
        { label: "Other", value: "other", description: "This field is some other kind of field, like text" },
        { label: "Ignore", value: "ignore", description: "Don't count this field as a specific type of stat" },
    ]
    let selectedCapabilityStatType: ScoutingStatType | undefined = $state(undefined);

    let gamePieceSelectorOpen: boolean = $state(false);
    let selectedGamePiece: GamePiece | null = $state(null);

    $effect(() => {
        if (season) {
            scoutingFieldData.season_uuid = season.uuid;
        }

        if (organization_uuid) {
            scoutingFieldData.organization_uuid = organization_uuid;
        }

        if (parent_uuid) {
            scoutingFieldData.parent_uuid = parent_uuid;
        }

        if (scouting_type) {
            scoutingFieldData.scouting_type = scouting_type;
        }
    });

    $effect(() => {
        if (scoutingFieldData.scouting_type == "match") {
            if (scoutingFieldData.field_type == "section") {
                scoutingFieldData.stat_type = "section";
            } else if (!["large_number", "small_number", "coarse_small_number", "choice", "multiple_choice", "boolean"].includes(scoutingFieldData.field_type)) {
                scoutingFieldData.stat_type = null;
            }
        }
    });

    $effect(() => {
        if (selectedGamePiece) {
            gamePieceSelectorOpen = false;
            scoutingFieldData.game_piece_uuid = selectedGamePiece.uuid;
        }
    })
</script>

<BaseDialog title="Add Field" description="Create a new scouting field" open={open}>
    
    <div class="flex flex-col gap-4">
        <p>
            Creating a 
            <span class="font-bold">{ scouting_type == "match" ? "Match" : "Pit" } Scouting Field</span> 
            for season 
            <span class="font-bold">{season?.year} {season?.name}</span>
        </p>

        <div>
            <FieldRenderer field={scoutingFieldData as NestableScoutingField} fields={[scoutingFieldData as NestableScoutingField]} editable={false} getStructure={() => {}} updateOrders={async () => {}} />
        </div>

        <Separator />
        
        <div class="flex flex-col gap-2">
            <p>Name</p>
            <Input placeholder="Field Name" bind:value={scoutingFieldData.name} />
            <p class="text-sm text-muted-foreground">The name of the field</p>
        </div>

        <div class="flex flex-col gap-2">
            <p>Description</p>
            <Input placeholder="Field Name" bind:value={scoutingFieldData.description} />
            <p class="text-sm text-muted-foreground">The name of the field</p>
        </div>

        <Separator />

        {#if scoutingFieldData.scouting_type == "match"}
            <div class="flex flex-col gap-2">
                <p>Field Type</p>
                <p class="text-sm text-muted-foreground">The field type defines what kind of data is collected with this field</p>

                <Select items={matchScoutingFieldTypes} bind:selectedValue={scoutingFieldData.field_type} bind:selected={selectedMatchScoutingFieldType} label="Field Type" selectPrompt="Select Field Type" />

                {#if selectedMatchScoutingFieldType}
                    <Alert.Root>
                        <Alert.Description>
                            {selectedMatchScoutingFieldType?.description}
                        </Alert.Description>
                    </Alert.Root>
                {/if}
            </div>
        {:else if scoutingFieldData.scouting_type == "pit"}
            <div class="flex flex-col gap-2">
                <p>Field Type</p>
                <p class="text-sm text-muted-foreground">The field type defines what kind of data is collected with this field</p>

                <Select items={pitScoutingFieldTypes} bind:selectedValue={scoutingFieldData.field_type} bind:selected={selectedPitScoutingFieldType} label="Field Type" selectPrompt="Select Field Type" />

                {#if selectedPitScoutingFieldType}
                    <Alert.Root>
                        <Alert.Description>
                            {selectedPitScoutingFieldType?.description}
                        </Alert.Description>
                    </Alert.Root>
                {/if}
            </div>
        {/if}

        {#if scoutingFieldData.scouting_type == "match"}
            {#if ["large_number", "small_number", "coarse_small_number"].includes(scoutingFieldData.field_type)}
                <div class="flex flex-col gap-2">
                    <p>Stat Type</p>
                    <p class="text-sm text-muted-foreground">The stat type defines what type of statistic this field represents</p>

                    <Select items={numberStatTypes} bind:selectedValue={scoutingFieldData.stat_type} bind:selected={selectedNumberStatType} label="Stat Type" selectPrompt="Select Stat Type" />

                    {#if selectedNumberStatType}
                        <Alert.Root>
                            <Alert.Description>
                                {selectedNumberStatType?.description}
                            </Alert.Description>
                        </Alert.Root>
                    {/if}
                </div>

            {:else if ["choice", "multiple_choice", "boolean"].includes(scoutingFieldData.field_type)}
                <div class="flex flex-col gap-2">
                    <p>Stat Type</p>
                    <p class="text-sm text-muted-foreground">The stat type defines what type of statistic this field represents</p>

                    <Select items={capabilityStatTypes} bind:selectedValue={scoutingFieldData.stat_type} bind:selected={selectedCapabilityStatType} label="Stat Type" selectPrompt="Select Stat Type" />

                    {#if selectedCapabilityStatType}
                        <Alert.Root>
                            <Alert.Description>
                                {selectedCapabilityStatType?.description}
                            </Alert.Description>
                        </Alert.Root>
                    {/if}
                </div>
            {/if}
        {/if}

        {#if ["auton_score", "auton_miss", "teleop_score", "teleop_miss"].includes(scoutingFieldData.stat_type ?? "")}
            <div class="flex flex-col gap-2">
                <p>Game Piece</p>
                <p class="text-sm text-muted-foreground">The stat type defines what game piece this specific statistic is tracking</p>

                <Button onclick={() => {gamePieceSelectorOpen = true}} variant={selectedGamePiece ? "outline" : "default"}>
                    {#if selectedGamePiece}
                        <p>{selectedGamePiece.name}</p>
                    {:else}
                        <p>Select game piece</p>
                    {/if}
                </Button>

                <BaseDialog title="Select Game Piece" description="Select a game piece to use for this field" open={gamePieceSelectorOpen}>
                    <GamePieceSelector season={season} bind:selected={selectedGamePiece} online={true} />
                </BaseDialog>
            </div>
        {/if}

        <!-- 
        TODO:
            - Add switch for required
            - Add system for showing options
            - Animate/transition conditional inputs
            - Create fields
            - Use this component to edit fields
        -->
    </div>
</BaseDialog>