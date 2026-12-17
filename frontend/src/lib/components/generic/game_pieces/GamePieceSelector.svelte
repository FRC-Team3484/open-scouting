<!-- 
@component
Universal game piece selector component. Exposes a bindable list of game pieces,
    and can load from the server game pieces instead of the local cache.

Props:
    - `season` (`Season | null`) - The season to load game pieces for. If not specified, loads all game pieces instead.
    - `gamePieces` (`GamePiece[]`) - The list of game pieces to display
    - `selected` (`GamePiece | null`) - The selected game piece
    - `online` (`boolean`) - If game pieces should be fetched from the server or not

TODO: Implement local game piece sync
-->

<script lang="ts">
	import { onMount } from "svelte";
	import { toast } from "svelte-sonner";
	import { CircleNotchIcon, InfoIcon, PuzzlePieceIcon } from "phosphor-svelte";

	import Button from "#lib/components/ui/button/button.svelte";
    import * as Card from "#lib/components/ui/card/index.ts";
    import * as AlertDialog from "#lib/components/ui/alert-dialog/index.ts";
	import { getGamepiecesGamepiecesGet, getSeasonGamepiecesGamepiecesSeasonSeasonUuidGet } from "#lib/api/index.ts";
	import type { GamePiece, Season } from "#lib/utils/db.ts";

    
    interface Props {
        season?: Season | null;
        gamePieces?: GamePiece[];
        selected?: GamePiece | null;
        online?: boolean;
    }
    let { season, gamePieces = $bindable([]), selected = $bindable(null), online = false }: Props = $props();

    let loading: boolean = $state(true);
    let selectedGamePieceUuid: string | null = $state(null);

    async function rebuildGamePieceCache() {
        // TODO: Implement local game piece sync
        console.warn("Local game piece sync is not implemented yet");
    }

    function selectGamePiece(gamePiece: GamePiece) {
        if (selectedGamePieceUuid == gamePiece.uuid) {
            selectedGamePieceUuid = null;
        } else {
            selectedGamePieceUuid = gamePiece.uuid;
        }
    }

    async function getGamePieces() {
        loading = true;
        if (online) {
            if (season) {
                await getSeasonGamepiecesGamepiecesSeasonSeasonUuidGet(season.uuid).then((response) => {
                    if (response.status === 200) {
                        gamePieces = response.data.map((g) => {
                            return {
                                uuid: g.uuid,
                                season_uuid: g.season,
                                name: g.name,
                                fetch_time: new Date()
                            }
                        })
                    } else {
                        toast.error("Failed to fetch game pieces");
                        console.warn("Failed to fetch game pieces");
                    }
                });
            } else {
                await getGamepiecesGamepiecesGet().then((response) => {
                    if (response.status === 200) {
                        gamePieces = response.data.map((g) => {
                            return {
                                uuid: g.uuid,
                                season_uuid: g.season,
                                name: g.name,
                                fetch_time: new Date()
                            }
                        })
                    } else {
                        toast.error("Failed to fetch game pieces");
                        console.warn("Failed to fetch game pieces");
                    }
                });
            }
        } else {
            // TODO: Implement local game piece cache sync
            console.warn("Local game piece sync is not implemented yet");
        }
        loading = false;
    }

    onMount(async () => {
        await getGamePieces();
    });

    $effect(() => {
        if (selectedGamePieceUuid) {
            const gamePiece = gamePieces.find((s) => s.uuid === selectedGamePieceUuid);
            if (gamePiece) {
                selected = gamePiece;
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
                <PuzzlePieceIcon weight="bold" size={25} />
                <p class="text-lg font-bold">Select Game Piece</p>
                {#if !online}
                    <AlertDialog.Root>
                        <AlertDialog.Trigger>
                            <Button size="icon-sm" variant="ghost"><InfoIcon weight="bold" /></Button>
                        </AlertDialog.Trigger>

                        <AlertDialog.Content>
                            <AlertDialog.Title>Game pieces are cached locally</AlertDialog.Title>
                            <AlertDialog.Description>
                                Game pieces are being displayed from the local cache. If data appears to be out of date, you can rebuild the game piece cache below. 
                            </AlertDialog.Description>

                            <AlertDialog.Footer>
                                <AlertDialog.Cancel type="button">Close</AlertDialog.Cancel>
                                <AlertDialog.Action type="button" onclick={async () => {await rebuildGamePieceCache()}}>Rebuild</AlertDialog.Action>
                            </AlertDialog.Footer>
                        </AlertDialog.Content>
                    </AlertDialog.Root>
                {/if}
            </div>

            {#if loading}
                <CircleNotchIcon weight="bold" class="animate-spin" size={32} />
            {:else if gamePieces.length == 0}
                <p>No game pieces found</p>
            {:else}
                <div class="flex flex-col gap-2">
                    {#each gamePieces as gamePiece}
                        <Card.Root>
                            <Card.Content>
                                <div class="flex flex-row gap-2 items-center justify-between">
                                    <div class="flex flex-row gap-2 items-center mr-4">
                                        <p class="font-bold">{gamePiece.name}</p>
                                    </div>

                                    <Button onclick={() => {selectGamePiece(gamePiece)}} variant={gamePiece.uuid === selectedGamePieceUuid ? "outline" : "default"}>
                                        {#if gamePiece.uuid === selectedGamePieceUuid}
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
