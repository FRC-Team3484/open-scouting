<!-- 
@component
The manage local data drawer for the menu

Allows for viewing the current space used by IndexedDB, delete data, and sync some data.

TODO: Further refactor this component, as it's long and hard to read through
TODO: Add field data rebuild button
-->
<script lang="ts">

    import { onMount } from "svelte";
    import { FloppyDiskIcon } from "phosphor-svelte";
	import { toast } from "svelte-sonner";
    import type Dexie from "dexie";

    import * as Sheet from "#lib/components/ui/sheet/index.ts";
	import Button from "../ui/button/button.svelte";
	import { Separator } from "../ui/separator";
	import Progress from "../ui/progress/progress.svelte";
    import * as Dialog from "../ui/dialog";
	import Badge from "../ui/badge/badge.svelte";

	import { db } from "#lib/utils/db.ts";
    import DrawerHeader from "#lib/components/generic/drawers/DrawerHeader.svelte";
	import { fetchEventData, fetchGamePieceData, fetchSeasonData, pushFiles, pushMatchScoutingData, pushUnsyncedPitScoutingData } from "#lib/utils/sync.ts";


    let totalSpace = $state(0);
    let usedSpace = $state(0);

    let seasons = $state(0);
    let fields = $state(0);
    let gamePieces = $state(0);
    let events = $state(0);
    let matchScoutingData = $state(0);
    let matchScoutingDataUnsynced = $state(0);
    let pitScoutingData = $state(0);
    let pitScoutingDataUnsynced = $state(0);
    let files = $state(0);
    let filesUnsynced = $state(0);

    /**
     * Get the space used by IndexedDB
     */
    function getSpaceUsed() {
        const quota = navigator.storage.estimate();
        quota.then((result) => {
            totalSpace = (result.quota / (1024 * 1024)).toFixed(2);
            usedSpace = (result.usage / (1024 * 1024)).toFixed(2);
        });
    }

    /**
     * Get the amount of each kind of data
     */
    async function getAmount() {
        seasons = await db.season.count();
        fields = await db.fields.count();
        gamePieces = await db.game_piece.count();
        events = await db.event.count();
        matchScoutingData = await db.match_scouting.count();
        matchScoutingDataUnsynced = await db.match_scouting.filter(m => m.synced === false).count();
        pitScoutingData = await db.pit_scouting.count();
        pitScoutingDataUnsynced = await db.pit_scouting.filter(m => m.synced === false).count();
        files = await db.files.count();
        filesUnsynced = await db.files.filter(m => m.synced === false).count();
    }

    /**
     * Mark all match scouting data as unsynced
     * 
     * Fix from https://github.com/FRC-Team3484/open-scouting/issues/157
     */
    async function markMatchScoutingDataAsUnsynced() {
        await db.match_scouting.toCollection().modify({
            synced: false
        });
        await getAmount();
    }

    /**
     * Delete all data in a db table
     * 
     * @param table The table to delete
     * @param name The human readable name of the table
     */
    async function deleteTable(table: Dexie.Table, name: string): Promise<void> {
        await table.clear().then(async () => {
            await getAmount();
            getSpaceUsed();
            toast.success(`Deleted all ${name} data`, { duration: 5000 });
        }).catch((error) => {
            console.warn(`Failed to delete ${name} data`, error);
            toast.error(`Failed to delete ${name} data`, { duration: 5000 });
        });
    }

    /**
     * Run a function and show a success or failure message
     * 
     * Used for fetching and pushing data
     * 
     * @param func The function to run
     * @param operationLabel The message to show on success
     * @param failureLabel The message to show on failure
     */
    async function runFunction(func: Function, operationLabel: string, failureLabel: string): Promise<void> {
        await func().then(async () => {
            await getAmount();
            getSpaceUsed();
            toast.success(operationLabel, { duration: 5000 });
        }).catch((error) => {
            console.warn(failureLabel, error);
            toast.error(failureLabel, { duration: 5000 });
        });
    }

    onMount(() => {
        getSpaceUsed();
        getAmount();
    });
</script>

<Sheet.Root>
    <Sheet.Trigger>
        <Button variant="outline" class="w-full"><FloppyDiskIcon weight="bold" /> Manage Local Data</Button>
    </Sheet.Trigger>

    <Sheet.Content class="max-h-[80vh] overflow-y-scroll lg:mx-64 2xl:mx-128 border-1 p-4 rounded-t-lg" side="bottom">
        <div class="flex flex-col overflow-y-scroll pr-2 gap-4">
            <DrawerHeader title="Manage Local Data" description="View and manage data stored locally on your device" />
            <Separator orientation="horizontal" />
            <div class="flex flex-col gap-4">
                <div class="flex flex-row gap-2 items-center">
                    <p>Used</p>
                    <p class="font-bold">~{usedSpace} MB</p>
                    <p>of</p>
                    <p class="font-bold">{totalSpace} MB</p>
                    <p>({((usedSpace / totalSpace) * 100).toFixed(2)}%)</p>
                </div>
                <Progress value={usedSpace} max={totalSpace} />
                <p class="text-sm text-muted-foreground">The total space allocated for Open Scouting's storage by your browser. If your device is low on storage, the avaliable space may be very low, and your browser may delete some of Open Scouting's data to save on space.</p>
                <p class="text-sm text-muted-foreground">Database changes may not be fully reflected until the page is reloaded.</p>
            </div>

            <Separator orientation="horizontal" />

            <div class="flex flex-col gap-2">
                <div class="flex flex-row gap-2 items-center flex-wrap">
                    <p class="font-bold">{seasons} Seasons</p>
                    <Dialog.Root>
                        <Dialog.Trigger>
                            <Button variant="outline">Delete</Button>
                        </Dialog.Trigger>
                        <Dialog.Content>
                            <Dialog.Title>Are you sure?</Dialog.Title>
                            <Dialog.Description>Are you sure you want to delete all seasons? This cannot be undone.</Dialog.Description>
                            <Dialog.Footer>
                                <Dialog.Close>
                                    <Button variant="outline">Cancel</Button>
                                </Dialog.Close>
                                <Dialog.Close>
                                    <Button type="submit" onclick={() => deleteTable(db.season, "season")}>Delete</Button>
                                </Dialog.Close>
                            </Dialog.Footer>
                        </Dialog.Content>
                    </Dialog.Root>
                    <Dialog.Root>
                        <Dialog.Trigger>
                            <Button variant="outline">Rebuild</Button>
                        </Dialog.Trigger>
                        <Dialog.Content>
                            <Dialog.Title>Are you sure?</Dialog.Title>
                            <Dialog.Description>Are you sure you want to rebuild the season data cache?</Dialog.Description>
                            <Dialog.Footer>
                                <Dialog.Close>
                                    <Button variant="outline">Cancel</Button>
                                </Dialog.Close>
                                <Dialog.Close>
                                    <Button type="submit" onclick={() => runFunction(fetchSeasonData, "Successfully fetched season data", "Failed to fetch season data")}>Rebuild</Button>
                                </Dialog.Close>
                            </Dialog.Footer>
                        </Dialog.Content>
                    </Dialog.Root>
                </div>
                <p class="text-sm text-muted-foreground">The season data for each year</p>
            </div>

            <div class="flex flex-col gap-2">
                <div class="flex flex-row gap-2 items-center flex-wrap">
                    <p class="font-bold">{fields} Fields</p>
                    <Dialog.Root>
                        <Dialog.Trigger>
                            <Button variant="outline">Delete</Button>
                        </Dialog.Trigger>
                        <Dialog.Content>
                            <Dialog.Title>Are you sure?</Dialog.Title>
                            <Dialog.Description>Are you sure you want to delete all fields? This cannot be undone.</Dialog.Description>
                            <Dialog.Footer>
                                <Dialog.Close>
                                    <Button variant="outline">Cancel</Button>
                                </Dialog.Close>
                                <Dialog.Close>
                                    <Button type="submit" onclick={() => deleteTable(db.fields, "fields")}>Delete</Button>
                                </Dialog.Close>
                            </Dialog.Footer>
                        </Dialog.Content>
                    </Dialog.Root>
                    <!-- <Dialog.Root>
                        <Dialog.Trigger>
                            <Button variant="outline">Rebuild</Button>
                        </Dialog.Trigger>
                        <Dialog.Content>
                            <Dialog.Title>Are you sure?</Dialog.Title>
                            <Dialog.Description>Are you sure you want to rebuild the field data cache?</Dialog.Description>
                            <Dialog.Footer>
                                <Dialog.Close>
                                    <Button variant="outline">Cancel</Button>
                                </Dialog.Close>
                                <Dialog.Close>
                                    <Button type="submit" onclick={() => runFunction(() => {}, "Successfully fetched field data", "Failed to fetch field data")}>Rebuild</Button>
                                </Dialog.Close>
                            </Dialog.Footer>
                        </Dialog.Content>
                    </Dialog.Root> -->
                </div>
                <p class="text-sm text-muted-foreground">The scouting field data</p>
            </div>

            <div class="flex flex-col gap-2">
                <div class="flex flex-row gap-2 items-center flex-wrap">
                    <p class="font-bold">{gamePieces} Game Pieces</p>
                    <Dialog.Root>
                        <Dialog.Trigger>
                            <Button variant="outline">Delete</Button>
                        </Dialog.Trigger>
                        <Dialog.Content>
                            <Dialog.Title>Are you sure?</Dialog.Title>
                            <Dialog.Description>Are you sure you want to delete all game pieces? This cannot be undone.</Dialog.Description>
                            <Dialog.Footer>
                                <Dialog.Close>
                                    <Button variant="outline">Cancel</Button>
                                </Dialog.Close>
                                <Dialog.Close>
                                    <Button type="submit" onclick={() => deleteTable(db.game_piece, "game_piece")}>Delete</Button>
                                </Dialog.Close>
                            </Dialog.Footer>
                        </Dialog.Content>
                    </Dialog.Root>
                    <Dialog.Root>
                        <Dialog.Trigger>
                            <Button variant="outline">Rebuild</Button>
                        </Dialog.Trigger>
                        <Dialog.Content>
                            <Dialog.Title>Are you sure?</Dialog.Title>
                            <Dialog.Description>Are you sure you want to rebuild the game piece cache?</Dialog.Description>
                            <Dialog.Footer>
                                <Dialog.Close>
                                    <Button variant="outline">Cancel</Button>
                                </Dialog.Close>
                                <Dialog.Close>
                                    <Button type="submit" onclick={() => runFunction(fetchGamePieceData, "Successfully fetched game piece data", "Failed to fetch game piece data")}>Rebuild</Button>
                                </Dialog.Close>
                            </Dialog.Footer>
                        </Dialog.Content>
                    </Dialog.Root>
                </div>
                <p class="text-sm text-muted-foreground">Game piece data, for all years</p>
            </div>

            <div class="flex flex-col gap-4">
                <div class="flex flex-col gap-2">
                    <div class="flex flex-row gap-2 items-center flex-wrap">
                        <p class="font-bold">{events} Event(s)</p>
                        <Dialog.Root>
                            <Dialog.Trigger>
                                <Button variant="outline">Delete</Button>
                            </Dialog.Trigger>
                            <Dialog.Content>
                                <Dialog.Title>Are you sure?</Dialog.Title>
                                <Dialog.Description>Are you sure you want to delete all event data? This cannot be undone.</Dialog.Description>
                                <Dialog.Footer>
                                    <Dialog.Close>
                                        <Button variant="outline">Cancel</Button>
                                    </Dialog.Close>
                                    <Dialog.Close>
                                        <Button type="submit" onclick={() => deleteTable(db.event, "event")}>Delete</Button>
                                    </Dialog.Close>
                                </Dialog.Footer>
                            </Dialog.Content>
                        </Dialog.Root>
                        <Dialog.Root>
                            <Dialog.Trigger>
                                <Button variant="outline">Rebuild</Button>
                            </Dialog.Trigger>
                            <Dialog.Content>
                                <Dialog.Title>Are you sure?</Dialog.Title>
                                <Dialog.Description>Are you sure you want to rebuild the event cache?</Dialog.Description>
                                <Dialog.Footer>
                                    <Dialog.Close>
                                        <Button variant="outline">Cancel</Button>
                                    </Dialog.Close>
                                    <Dialog.Close>
                                        <Button type="submit" onclick={() => runFunction(fetchEventData, "Successfully fetched event data", "Failed to fetch event data")}>Rebuild</Button>
                                    </Dialog.Close>
                                </Dialog.Footer>
                            </Dialog.Content>
                        </Dialog.Root>
                    </div>
                    <p class="text-sm text-muted-foreground">The TBA events for all years, stored locally for offline use and faster loading</p>
                </div>

                <div class="flex flex-col gap-2">
                    <div class="flex flex-row gap-2 items-center flex-wrap">
                        <p class="font-bold">{matchScoutingData} Match Scouting Submissions</p>
                        {#if matchScoutingDataUnsynced > 0}
                            <Badge variant="destructive">{matchScoutingDataUnsynced} Unsynced</Badge>
                            <Dialog.Root>
                                <Dialog.Trigger>
                                    <Button>Sync</Button>
                                </Dialog.Trigger>
                                <Dialog.Content>
                                    <Dialog.Title>Are you sure?</Dialog.Title>
                                    <Dialog.Description>Are you sure you want to sync match scouting data?</Dialog.Description>
                                    <Dialog.Footer>
                                        <Dialog.Close>
                                            <Button variant="outline">Cancel</Button>
                                        </Dialog.Close>
                                        <Dialog.Close>
                                            <Button type="submit" onclick={() => runFunction(pushMatchScoutingData, "Successfully uploaded match scouting data", "Failed to upload match scouting data")}>Sync</Button>
                                        </Dialog.Close>
                                    </Dialog.Footer>
                                </Dialog.Content>
                            </Dialog.Root>
                        {/if}
                        <Dialog.Root>
                            <Dialog.Trigger>
                                <Button variant="outline">Delete</Button>
                            </Dialog.Trigger>
                            <Dialog.Content>
                                <Dialog.Title>Are you sure?</Dialog.Title>
                                <Dialog.Description>Are you sure you want to delete all match scouting data? This cannot be undone, and any unsynced data will be completely lost.</Dialog.Description>
                                <Dialog.Footer>
                                    <Dialog.Close>
                                        <Button variant="outline">Cancel</Button>
                                    </Dialog.Close>
                                    <Dialog.Close>
                                        <Button type="submit" onclick={() => deleteTable(db.match_scouting, "match scouting")}>Delete</Button>
                                    </Dialog.Close>
                                </Dialog.Footer>
                            </Dialog.Content>
                        </Dialog.Root>
                        <Button onclick={() => markMatchScoutingDataAsUnsynced()}>Make All Unsynced</Button>
                    </div>
                    <p class="text-sm text-muted-foreground">Match scouting data stored locally, in case of poor connection requiring reports to be submitted later</p>
                </div>

                <div class="flex flex-col gap-2">
                    <div class="flex flex-row gap-2 items-center flex-wrap">
                        <p class="font-bold">{pitScoutingData} Team Pits</p>
                        {#if pitScoutingDataUnsynced > 0}
                            <Badge variant="destructive">{pitScoutingDataUnsynced} Unsynced</Badge>
                            <Dialog.Root>
                                <Dialog.Trigger>
                                    <Button>Sync</Button>
                                </Dialog.Trigger>
                                <Dialog.Content>
                                    <Dialog.Title>Are you sure?</Dialog.Title>
                                    <Dialog.Description>Are you sure you want to sync all unsynced pit scouting data?</Dialog.Description>
                                    <Dialog.Footer>
                                        <Dialog.Close>
                                            <Button variant="outline">Cancel</Button>
                                        </Dialog.Close>
                                        <Dialog.Close>
                                            <Button type="submit" onclick={() => runFunction(pushUnsyncedPitScoutingData, "Successfully uploaded all unsynced pit scouting data", "Failed to upload pit scouting data")}>Sync</Button>
                                        </Dialog.Close>
                                    </Dialog.Footer>
                                </Dialog.Content>
                            </Dialog.Root>
                        {/if}
                        <Dialog.Root>
                            <Dialog.Trigger>
                                <Button variant="outline">Delete</Button>
                            </Dialog.Trigger>
                            <Dialog.Content>
                                <Dialog.Title>Are you sure?</Dialog.Title>
                                <Dialog.Description>Are you sure you want to delete all pit scouting data? This cannot be undone, and any unsynced data will be completely lost.</Dialog.Description>
                                <Dialog.Footer>
                                    <Dialog.Close>
                                        <Button variant="outline">Cancel</Button>
                                    </Dialog.Close>
                                    <Dialog.Close>
                                        <Button type="submit" onclick={() => deleteTable(db.pit_scouting, "pit scouting")}>Delete</Button>
                                    </Dialog.Close>
                                </Dialog.Footer>
                            </Dialog.Content>
                        </Dialog.Root>
                    </div>
                    <p class="text-sm text-muted-foreground">Pit scouting data for each team at each event in each season that you've loaded. Used to manage the live pit scouting page, and keep you and the other scouts up to date.</p>
                </div>

                <div class="flex flex-col gap-2">
                    <div class="flex flex-row gap-2 items-center flex-wrap">
                        <p class="font-bold">{files} Files</p>
                        {#if filesUnsynced > 0}
                            <Badge variant="destructive">{filesUnsynced} Unsynced</Badge>
                            <Dialog.Root>
                                <Dialog.Trigger>
                                    <Button>Sync</Button>
                                </Dialog.Trigger>
                                <Dialog.Content>
                                    <Dialog.Title>Are you sure?</Dialog.Title>
                                    <Dialog.Description>Are you sure you want to sync files?</Dialog.Description>
                                    <Dialog.Footer>
                                        <Dialog.Close>
                                            <Button variant="outline">Cancel</Button>
                                        </Dialog.Close>
                                        <Dialog.Close>
                                            <Button type="submit" onclick={() => runFunction(pushFiles, "Successfully uploaded files", "Failed to upload files")}>Sync</Button>
                                        </Dialog.Close>
                                    </Dialog.Footer>
                                </Dialog.Content>
                            </Dialog.Root>
                        {/if}
                        <Dialog.Root>
                            <Dialog.Trigger>
                                <Button variant="outline">Delete</Button>
                            </Dialog.Trigger>
                            <Dialog.Content>
                                <Dialog.Title>Are you sure?</Dialog.Title>
                                <Dialog.Description>Are you sure you want to delete all files? This cannot be undone, and any unsynced data will be completely lost.</Dialog.Description>
                                <Dialog.Footer>
                                    <Dialog.Close>
                                        <Button variant="outline">Cancel</Button>
                                    </Dialog.Close>
                                    <Dialog.Close>
                                        <Button type="submit" onclick={() => deleteTable(db.files, "files")}>Delete</Button>
                                    </Dialog.Close>
                                </Dialog.Footer>
                            </Dialog.Content>
                        </Dialog.Root>
                    </div>
                    <p class="text-sm text-muted-foreground">Files stored on your device. Primarily used for pit scouting image uploads, and to ensure images will be uploaded later. Files are automatically deleted once they are uploaded.</p>
                </div>
            </div>
        </div>
    </Sheet.Content>
</Sheet.Root>
