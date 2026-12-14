<!-- 
@component
Handles creating and editing game pieces on the admin's match scouting fields page
-->
<script lang="ts">
	import { toast } from "svelte-sonner";
	import { PlusCircleIcon, XIcon } from "phosphor-svelte";

    import * as Card from "#lib/components/ui/card/index.js";
	import Button from "../ui/button/button.svelte";
	import Input from "../ui/input/input.svelte";
    import * as AlertDialog from "#lib/components/ui/alert-dialog/index.js";
	import Label from "../ui/label/label.svelte";

	import type { Season } from "#lib/utils/db.ts";
    import { getSeasonGamepiecesGamepiecesSeasonSeasonUuidGet, createGamepieceGamepiecesCreatePost, deleteGamepieceGamepiecesDeleteGamepieceUuidDelete } from "#lib/api/gamepieces/gamepieces.ts"
    import { type GamepieceRequest, type GamepieceResponse } from "#lib/api/model/index.ts";
	import SeasonSelector from "../generic/seasons/SeasonSelector.svelte";
	import BaseDialog from "../generic/dialogs/BaseDialog.svelte";


    let gamePieces: GamepieceResponse[] = $state([]);
    let selectedSeason: Season | null = $state(null);
    let seasons: Season[] = $state([]);
    let createGamePieceOpen: boolean = $state(false);
    let gamePieceName: string = $state("");

    async function createGamePiece() {
        if (!selectedSeason?.uuid) { return; }

        const data: GamepieceRequest = {
            season_uuid: selectedSeason?.uuid,
            name: gamePieceName
        }
        await createGamepieceGamepiecesCreatePost(data).then(async (response) => {
            if (response.status == 200) {
                toast.success("Created game piece");
                await getGamePieces();
                gamePieceName = "";
                createGamePieceOpen = false;
            } else {
                toast.warning("Failed to create game piece");
            }
        })
    }
    
    /**
     * Get all game pieces from the server
     */
    async function getGamePieces() {
        if (!selectedSeason?.uuid) { return; }
        const response = await getSeasonGamepiecesGamepiecesSeasonSeasonUuidGet(selectedSeason?.uuid);
        if (response.status === 200) {
            gamePieces = response.data;
        } else {
            toast.error("Failed to get game pieces", { duration: 5000 });
        }
    }

    /**
     * Delete a game piece from the server
     * @param uuid The UUID of the game piece to delete
     */
    async function deleteGamePiece(uuid: string) {
        await deleteGamepieceGamepiecesDeleteGamepieceUuidDelete(uuid).then((request) => {
            if (request.status === 200) {
                getGamePieces();
            } else {
                toast.error("Failed to delete game piece", { duration: 5000 });
            }
        });
    }

    /**
     * If season_uuid changes, fetch game pieces again
     */
    $effect(() => {
        if (!selectedSeason) {
            gamePieces = [];
        } else {
            getGamePieces();
        }
    });
</script>

<Card.Root>
    <Card.Header>
        <Card.Title>Game Pieces</Card.Title>
        <Card.Description>A game piece should be created for each game piece that will be used in the fields for a season</Card.Description>
    </Card.Header>

    <Card.Content>
        <div class="flex flex-col lg:flex-row gap-4 lg:gap-8">
            <SeasonSelector bind:selected={selectedSeason} bind:seasons={seasons} online={true} />

            <Card.Root class="w-auto">
                <Card.Content>
                    <div class="flex flex-col gap-2">
                    {#if !selectedSeason}
                        <p class="text-sm opacity-80">Select season</p>
                    {:else if gamePieces.length == 0}
                        <p class="text-sm opacity-80">No game pieces found</p>
                    {:else}
                            {#each gamePieces as game_piece}
                                <Card.Root>
                                    <Card.Content>
                                        <div class="flex flex-row gap-2 items-center justify-between">
                                            <p>{game_piece.name}</p>
                                            <AlertDialog.Root>
                                                <AlertDialog.Trigger>
                                                    <Button variant="destructive" size="icon"><XIcon weight="bold" /></Button>
                                                </AlertDialog.Trigger>
                                                <AlertDialog.Content>
                                                    <AlertDialog.Header>
                                                        <AlertDialog.Title>Are you sure?</AlertDialog.Title>
                                                        <AlertDialog.Description>This will permanently delete the game piece, and is not reversible. This may temporarially break fields that rely on this game piece.</AlertDialog.Description>
                                                    </AlertDialog.Header>
                                                    <AlertDialog.Footer>
                                                        <AlertDialog.Cancel type="button">Cancel</AlertDialog.Cancel>
                                                        <AlertDialog.Action type="button" onclick={() => deleteGamePiece(game_piece.uuid)}>Delete</AlertDialog.Action>
                                                    </AlertDialog.Footer>
                                                </AlertDialog.Content>
                                            </AlertDialog.Root>
                                        </div>
                                    </Card.Content>
                                </Card.Root>
                            {/each}
                            {/if}
                            
                            <Button onclick={() => {createGamePieceOpen = true}} disabled={!selectedSeason}><PlusCircleIcon weight="bold" /> Add Game Piece</Button>
                        </div>
                </Card.Content>
            </Card.Root>

            <BaseDialog title="Create Game Piece" description="Create a new game piece on the server" open={createGamePieceOpen}>
                <p class="mb-4">Creating game piece for season <span class="font-bold">{selectedSeason?.name}</span></p>
                <Label>Name</Label>
                <Input bind:value={gamePieceName} placeholder="Game piece name" />

                <Button onclick={() => createGamePiece()} disabled={gamePieceName == "" || !selectedSeason}>Create</Button>
            </BaseDialog>
        </div>
    </Card.Content>
</Card.Root>
