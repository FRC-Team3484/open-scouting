<!-- 
@component
Container component to display the PitScoutingFields component on the admin page

Unlike the MatchScoutingFieldsManager, this component is only used on the admin page. 
    Pit scouting for other users is all handled by `pit_scouting/+page.svelte`
-->
<script lang="ts">
	import { onMount } from "svelte";

    import * as Card from "#lib/components/ui/card/index.js";
    import * as Select from "#lib/components/ui/select/index.js";
    
	import PitScoutingFields from "../generic/PitScoutingFields.svelte";
	import { getSeasonsSeasonsGet } from "#lib/api/seasons/seasons.ts";
	import type { SeasonResponse } from "#lib/api/model/index.ts";

    let seasons: SeasonResponse[] = $state([]);
    let selected_season_uuid: string | undefined = $state("");
    const seasons_label = $derived(
        seasons.find((f) => f.uuid === selected_season_uuid)?.name ?? "Select a season"
    );
    let selected_season: SeasonResponse | undefined = $derived(
        seasons.find((f) => f.uuid === selected_season_uuid)
    )

    /**
     * Get all seasons from the server. Fetching from the server is good here, because we don't want stale data on the admin page.
     * 
     * Sets the currently selected season to the active season from the list
     */
    async function get_seasons() {
        seasons = (await getSeasonsSeasonsGet()).data;
        const active_season = seasons.find((f) => f.active)

        selected_season_uuid = active_season?.uuid;
    }

    onMount(async () => {
        get_seasons();
    });
</script>

<Card.Root class="w-auto min-w-64 mb-4">

    <Card.Header>
        <Card.Title>Pit Scouting Questions</Card.Title>
        <Card.Description>Manage pit scouting questions for a season</Card.Description>
    </Card.Header>

    <Card.Content>
        <div class="flex flex-row gap-2 flex-wrap items-center">
            <p>Season</p>
            <Select.Root type="single" name="season" bind:value={selected_season_uuid}>
                <Select.Trigger>
                    {seasons_label}
                </Select.Trigger>
                <Select.Content>
                    <Select.Label>Seasons</Select.Label>
                    {#each seasons as season}
                        <Select.Item value={season.uuid} label={season.name} />
                    {/each}
                </Select.Content>
            </Select.Root>
        </div>
    </Card.Content>
</Card.Root>

{#if selected_season}
    <PitScoutingFields season_uuid={selected_season.uuid} year={selected_season.year} editable={true} />
{/if}
