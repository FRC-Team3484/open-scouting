<!-- 
@component
Universal season selector component. Exposes a bindable list of seasons, 
    and can be told to fetch seasons from the server instead of the cache.

Props:
    - `seasons` (`Season[]`) - The list of seasons to display
    - `selected` (`Season | null`) - The selected season
    - `online` (`boolean`) - Whether to fetch seasons from the server
-->
<script lang="ts">
	import { toast } from "svelte-sonner";
	import { onMount } from "svelte";
	import { CalendarDotsIcon, CircleNotchIcon, InfoIcon } from "phosphor-svelte";

    import * as Card from "#lib/components/ui/card/index.js";
    import * as AlertDialog from "#lib/components/ui/alert-dialog/index.js";
	import Badge from "#lib/components/ui/badge/badge.svelte";
	import Button from "#lib/components/ui/button/button.svelte";

	import { db, type Season } from "#lib/utils/db.ts";
	import { fetchSeasonData } from "#lib/utils/sync.ts";
	import { getSeasonsSeasonsGet } from "#lib/api/seasons/seasons.ts";


    interface Props {
        seasons?: Season[];
        selected?: Season | null;
        online?: boolean;
    }
    let { seasons = $bindable([]), selected = $bindable(null), online = false }: Props = $props();

    let loading: boolean = $state(true);
    let selectedSeasonUuid: string | null = $state(null);

    /**
     * Rebuilds the season cache
     */
    async function rebuildSeasonCache() {
        await db.season.clear();
        await fetchSeasonData();
    }

    function selectSeason(season: Season) {
        if (selectedSeasonUuid == season.uuid) {
            selectedSeasonUuid = null;
        } else {
            selectedSeasonUuid = season.uuid;
        }
    }

    /**
     * Fetches seasons from the server based on the online mode
     */
    async function getSeasons() {
        loading = true;
        if (online) {
            await getSeasonsSeasonsGet().then((response) => {
                if (response.status === 200) {
                    seasons = response.data.map((s) => {
                        return {
                            uuid: s.uuid,
                            year: s.year,
                            name: s.name,
                            active: s.active,
                            fetch_time: new Date()
                        }
                    })
                } else {
                    toast.error("Failed to fetch seasons");
                    console.log("Failed to fetch seasons");
                }
            });
        } else {
            seasons = await db.season.toArray();
        }
        loading = false;
    }

    onMount(async () => {
        await getSeasons();
    });

    $effect(() => {
        if (selectedSeasonUuid) {
            const season = seasons.find((s) => s.uuid === selectedSeasonUuid);
            if (season) {
                selected = season;
            } else {
                selected = null;
            }
        } else {
            selected = null;
        }
    });
</script>

<Card.Root>
    <Card.Content>
        <div class="flex flex-col gap-4 items-center">
            <div class="flex flex-row gap-2 items-center">
                <CalendarDotsIcon weight="bold" size={25} />
                <p class="text-lg font-bold">Select Season</p>
                {#if !online}
                    <AlertDialog.Root>
                        <AlertDialog.Trigger>
                            <Button size="icon-sm" variant="ghost"><InfoIcon weight="bold" /></Button>
                        </AlertDialog.Trigger>

                        <AlertDialog.Content>
                            <AlertDialog.Title>Seasons are cached locally</AlertDialog.Title>
                            <AlertDialog.Description>
                                Seasons are being displayed from the local cache. If data appears to be out of date, you can rebuild the season cache below. 
                            </AlertDialog.Description>

                            <AlertDialog.Footer>
                                <AlertDialog.Cancel type="button">Close</AlertDialog.Cancel>
                                <AlertDialog.Action type="button" onclick={async () => {await rebuildSeasonCache()}}>Rebuild</AlertDialog.Action>
                            </AlertDialog.Footer>
                        </AlertDialog.Content>
                    </AlertDialog.Root>
                {/if}
            </div>

            {#if loading}
                <CircleNotchIcon weight="bold" class="animate-spin" size={32} />
            {:else if seasons.length == 0}
                <p>No seasons found</p>
            {:else}
                <div class="flex flex-col gap-2">
                    {#each seasons as season}
                        <Card.Root>
                            <Card.Content>
                                <div class="flex flex-row gap-2 items-center justify-between">
                                    <div class="flex flex-row gap-2 items-center mr-4">
                                        <p class="font-bold">{season.name}</p>
                                        <p>{season.year}</p>
                                        {#if season.active}
                                            <Badge>Active</Badge>
                                        {/if}
                                    </div>

                                    <Button onclick={() => {selectSeason(season)}} variant={season.uuid === selectedSeasonUuid ? "outline" : "default"}>
                                        {#if season.uuid === selectedSeasonUuid}
                                            Deselect
                                        {:else}
                                            Select
                                        {/if}
                                    </Button>
                                </div>
                            </Card.Content>
                        </Card.Root>
                    {/each}
                </div>
            {/if}
        </div>
    </Card.Content>
</Card.Root>
