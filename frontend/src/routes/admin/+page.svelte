<!-- 
The admin page

This page is only accessible to superusers. Allows for managing seasons, match scouting fields, pit scouting questions, users, events, match scouting data, and pit scouting data.
Presents a warning dialog to the user when in production.
-->
<script lang="ts">
    import { onMount, tick } from "svelte";
    import { PUBLIC_MODE } from '$app/env/public';
    import { overrideItemIdKeyNameBeforeInitialisingDndZones } from "svelte-dnd-action";
    import { CircleNotchIcon, HouseIcon, WifiSlashIcon } from "phosphor-svelte";
    import { goto } from "$app/navigation";
    import { online } from "svelte/reactivity/window";
    import { navigating } from "$app/state";

    import * as Card from "#lib/components/ui/card/index.js";
	import Button from "#lib/components/ui/button/button.svelte";
	import Separator from "#lib/components/ui/separator/separator.svelte";
    import * as AlertDialog from "#lib/components/ui/alert-dialog/index.js";
	import Badge from "#lib/components/ui/badge/badge.svelte";
    
	import PageContainer from "#lib/components/layout/PageContainer.svelte";
	import SeasonsManager from "#lib/components/admin/SeasonsManager.svelte";
	import AdminHeader from "#lib/components/admin/AdminHeader.svelte";
	import UsersManager from "#lib/components/admin/UsersManager.svelte";
	import EventManager from "#lib/components/admin/EventsManager.svelte";
	import MatchScoutingSubmissionsManager from "#lib/components/admin/MatchScoutingSubmissionsManager.svelte";
	import PitScoutingDataManager from "#lib/components/admin/PitScoutingDataManager.svelte";
	import { getReportsCountReportsGetCountGet } from "#lib/api/reports/reports.ts";
	import ReportsManager from "#lib/components/admin/ReportsManager.svelte";
	import { getRepairCountRepairsGetCountGet } from "#lib/api/repairs/repairs.ts";
	import RepairsManager from "#lib/components/admin/RepairsManager.svelte";
	import { user } from "#lib/utils/auth.ts";
	import OfflineWarning from "#lib/components/generic/OfflineWarning.svelte";
	import ScoutingFieldsManager from "#lib/components/admin/ScoutingFieldsManager.svelte";
	import GamePieceManager from "#lib/components/admin/GamePieceManager.svelte";


    type Page = "start" | "seasons" | "scouting_fields" | "game_pieces" | "users" | "events" | "match_scouting" | "pit_scouting" | "reports" | "repairs";
    let page: Page = $state("start");
    let show_warning_dialog: boolean = $state(!(PUBLIC_MODE == "dev"));
    let reportCount: number | null = $state(null);
    let repairCount: number | null = $state(null);
    let isInitialized: boolean = $state(false);

    overrideItemIdKeyNameBeforeInitialisingDndZones("uuid");
    
    /**
     * Navigates to the given page
     * 
     * @param nextPage The page to navigate to
     */
    function handleNavigate(nextPage: string): void {
        page = <Page>nextPage;
    }

    /**
     * Get the number of reports that need to be reviewed
     */
    async function getReportCount() {
        await getReportsCountReportsGetCountGet().then((response) => {
            if (response.status === 200) {
                reportCount = response.data;
            }
        })
    }

    /**
     * Get the number of repairs that need to be completed
     */
    async function getRepairCount() {
        await getRepairCountRepairsGetCountGet().then((response) => {
            if (response.status === 200) {
                repairCount = response.data;
            }
        })
    }

    /**
     * Sets the page in the URL params
     * @param page
     */
    function setPageInUrl(page: Page) {
        const url = new URL(window.location.href);

        url.searchParams.set("page", page);

        tick().then(() => {
            goto(url, { shallow: true });
        });
    }

    /**
     * Get the page from the URL params
     */
    function getPageFromUrl(): Page {
        const url = new URL(window.location.href);

        return url.searchParams.get("page") as Page ?? "start";
    }

    /**
     * When the component mounts, check if the user is authenticated. 
     * If they're not a superuser, redirect them back to the index page.
     */
    onMount(() => {
        setTimeout(async () => {
            if (!$user.authenticated || !$user.user?.is_superuser) {
                await goto("/");
            } else {
                getReportCount();
                getRepairCount();
        
                page = getPageFromUrl();

                if (page != "start") {
                    show_warning_dialog = false;
                } else {
                    show_warning_dialog = true;
                }
                
                isInitialized = true;
            }
        }, 500);
    });

    $effect(() => {
        const currentPage = page; 
        
        if (isInitialized) {
            setPageInUrl(currentPage);
        }
    });
</script>

<PageContainer showLoading>
    {#if !$user.authenticated && !$user.user?.is_superuser}
        <CircleNotchIcon weight="bold" class="animate-spin" size={32} />
    {:else if !online.current}
        <OfflineWarning text="You're offline, so you won't be able to make administrator changes to the server." />
    {:else}
        {#if page === "start"}
            <Card.Root class="w-auto min-w-64">
                <Card.Header>
                    <Card.Title>Server Administration</Card.Title>
                    <Card.Description>Manage the server's seasons, fields, users, and events</Card.Description>
                </Card.Header>

                <Card.Content>
                    <div class="flex flex-col gap-4">
                        <Button id="seasons" onclick={() => page = "seasons"}>Manage Seasons</Button>

                        <Separator orientation="horizontal" />

                        <Button onclick={() => page = "scouting_fields"}>Manage Scouting Fields</Button>
                        <Button onclick={() => page = "game_pieces"}>Manage Game Pieces</Button>

                        <Separator orientation="horizontal" />

                        <Button onclick={() => page = "users"}>Manage Users</Button>
                        <Button onclick={() => page = "events"}>Manage Events</Button>
                        <Button onclick={() => page = "match_scouting"}>Manage Match Scouting Data</Button>
                        <Button onclick={() => page = "pit_scouting"}>Manage Pit Scouting Data</Button>

                        <Separator orientation="horizontal" />

                        <Button onclick={() => page = "reports"}>
                            Manage Reports
                            {#if reportCount}
                                <Badge variant="secondary">{reportCount}</Badge>
                            {:else}
                                <CircleNotchIcon weight="bold" class="animate-spin" />
                            {/if}
                        </Button>
                        <Button onclick={() => page = "repairs"}>
                            Manage Repairs
                            {#if repairCount}
                                <Badge variant="secondary">{repairCount}</Badge>
                            {:else}
                                <CircleNotchIcon weight="bold" class="animate-spin" />
                            {/if}
                        </Button>
                    </div>
                </Card.Content>
            </Card.Root>

        {:else if page === "seasons"}
            <AdminHeader handleNavigate={handleNavigate}/>
            <SeasonsManager />

        {:else if page === "scouting_fields"}
            <AdminHeader handleNavigate={handleNavigate}/>
            <ScoutingFieldsManager />

        {:else if page === "game_pieces"}
            <AdminHeader handleNavigate={handleNavigate} />
            <GamePieceManager />

        {:else if page === "users"}
            <AdminHeader handleNavigate={handleNavigate}/>
            <UsersManager />

        {:else if page === "events"}
            <AdminHeader handleNavigate={handleNavigate}/>
            <EventManager />

        {:else if page === "match_scouting"}
            <AdminHeader handleNavigate={handleNavigate}/>
            <MatchScoutingSubmissionsManager />

        {:else if page === "pit_scouting"}
            <AdminHeader handleNavigate={handleNavigate}/>
            <PitScoutingDataManager />

        {:else if page === "reports"}
            <AdminHeader handleNavigate={handleNavigate}/>
            <ReportsManager />

        {:else if page === "repairs"}
            <AdminHeader handleNavigate={handleNavigate}/>
            <RepairsManager />

        {/if}
    {/if}
</PageContainer>

<AlertDialog.Root open={show_warning_dialog}>
    <AlertDialog.Content>
        <AlertDialog.Title>Open Scouting Administration</AlertDialog.Title>
        <AlertDialog.Description>By continuing, understand that changes made here are irreversible, and may cause unintended consequences. Know what you're doing and proceed with caution.</AlertDialog.Description>
        
        <AlertDialog.Footer>
            <AlertDialog.Action onclick={() => {show_warning_dialog = false}}>Continue</AlertDialog.Action>
        </AlertDialog.Footer>
    </AlertDialog.Content>
</AlertDialog.Root>
