<script lang="ts">
    import * as Card from "#lib/components/ui/card/index.ts";

	import type { Season } from "#lib/utils/db.ts";
	import { RobotIcon } from "phosphor-svelte";
	import FieldsManager from "../generic/fields/FieldsManager.svelte";
	import SeasonSelector from "../generic/seasons/SeasonSelector.svelte";
	import Button from "../ui/button/button.svelte";
	import Separator from "../ui/separator/separator.svelte";

    let selectedSeason: Season | null = $state(null);

    let scoutingType: "match" | "pit" | null = $state(null);
</script>

<div class="flex flex-col lg:flex-row gap-4 w-full">
    <div class="flex h-min">
        <Card.Root>
            <Card.Content>
                <div class="flex flex-col gap-4">
                    <p class="text-xl font-bold">Scouting Fields Editor</p>
                    <SeasonSelector bind:selected={selectedSeason} online={true} />
                    <Separator orientation="horizontal" />
        
                    <Card.Root>
                        <Card.Content>
                            <div class="flex flex-col gap-4">
                                <p class="text-lg font-bold">Select type of field to edit</p>
                                <Button onclick={() => scoutingType = "match"} disabled={!selectedSeason || scoutingType == "match"}>Match Scouting</Button>
                                <Button onclick={() => scoutingType = "pit"} disabled={!selectedSeason || scoutingType == "pit"}>Pit Scouting</Button>
                            </div>
                        </Card.Content>
                    </Card.Root>
                </div>
            </Card.Content>
        </Card.Root>
    </div>
    
    <div class="w-1/2">
        {#if selectedSeason && scoutingType}
            {#if scoutingType == "match"}
                <FieldsManager scoutingType="match" mode="edit" context={{seasonUuid: selectedSeason?.uuid, organizationUuid: null}} />
            {:else if scoutingType == "pit"}
                <FieldsManager scoutingType="pit" mode="edit" context={{seasonUuid: selectedSeason?.uuid, organizationUuid: null}} />
            {/if}
        {:else}
            <Card.Root class="h-fit p-8">
                <Card.Content>
                    <p>Select a season and scouting type</p>
                </Card.Content>
            </Card.Root>
        {/if}
    </div>
</div>
