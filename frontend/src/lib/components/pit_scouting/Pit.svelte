<!-- 
@component
Represents a single pit on the pit scouting page

Renders questions for this pit, gets how complete it is, and allows for expanding each pit.

Props:
    - `pit` (`PitScoutingData`) - The pit data
    - `pit_questions` (`SeasonPitScoutingQuestion[]`) - The loaded pit questions
    - `user` (`UserResponse | null`) - The user from the parent
    - `show_avatar` (`boolean`) - Whether to show the avatar of the user that created this pit
    - `expanded` (`boolean`) - Whether this pit is expanded
-->
<script lang="ts">
	import { slide } from "svelte/transition";
	import { CaretDownIcon, CaretUpIcon, CheckCircleIcon, DotsThreeCircleIcon, FlagIcon, XCircleIcon } from "phosphor-svelte";

    import * as Card from "#lib/components/ui/card/index.js";
	import Button from "../ui/button/button.svelte";

	import type { PitScoutingData, SeasonPitScoutingQuestion } from "#lib/utils/db.ts";
	import TextQuestion from "../generic/pit_questions/main/TextQuestion.svelte";
	import NumberQuestion from "../generic/pit_questions/main/NumberQuestion.svelte";
	import BooleanQuestion from "../generic/pit_questions/main/BooleanQuestion.svelte";
	import ChoiceQuestion from "../generic/pit_questions/main/ChoiceQuestion.svelte";
	import ImageQuestion from "../generic/pit_questions/main/ImageQuestion.svelte";
	import CreateReportDialog from "../generic/reports/CreateReportDialog.svelte";
	import { pitVisibility } from "./pitVisibility";
	import { type UserResponse } from "#lib/api/model/index.ts";


    interface Props {
        pit: PitScoutingData
        pit_questions: SeasonPitScoutingQuestion[]
        user: UserResponse | null
        show_avatar?: boolean
        expanded?: boolean
    }
    let { pit, pit_questions, user, show_avatar = false, expanded = false }: Props = $props();

    let pitCompletion: {answered: number, total: number, status: "done" | "incomplete" | "none"} = $derived.by(() => {
        if (!pit || !pit_questions?.length) {
            return {
                answered: 0,
                total: pit_questions?.length ?? 0,
                status: "none" as "done" | "incomplete" | "none"
            };
        }

        const answered = pit_questions.filter(q =>
            pit.answers?.some(a => a.field_uuid === q.uuid && q.required === true)
        ).length;
        const answeredOptional = pit_questions.filter(q =>
            pit.answers?.some(a => a.field_uuid === q.uuid && q.required === false)
        ).length;

        let status: "done" | "incomplete" | "none" = "none";

        if (answered === pit_questions.filter(q => q.required).length) {
            status = "done";
        } else if (answered > 0) {
            status = "incomplete";
        } else if (answeredOptional > 0) {
            status = "incomplete";
        }

        return {
            answered: answered + answeredOptional,
            total: pit_questions.filter(q => q.required).length,
            status
        };
    });

    let avatar_loaded: boolean = $state(true);

    let reportContentOpen: boolean = $state(false);
</script>

<Card.Root class="w-full md:w-auto min-w-64 md:min-w-lg">
    <Card.Content>
        <div class="flex flex-col gap-2 md:gap-4" data-teamNumber={pit.team_number} use:pitVisibility={pit.team_number}>
            <div class="flex flex-row gap-2 items-center justify-between">
                <div class="flex flex-row gap-2 items-center flex-wrap cursor-pointer" onclick={() => expanded = !expanded} tabindex="0" onkeydown={(e) => { if (e.key === "Enter") { expanded = !expanded; }}} role="button">
                    {#if show_avatar && avatar_loaded}
                        <img src={`https://www.thebluealliance.com/avatar/2026/frc${pit.team_number}.png`} class="w-10 h-10 aspect-square rounded-md bg-accent p-1" onerror={() => avatar_loaded = false} alt={`Avatar for team ${pit.team_number}`}>
                    {/if}

                    {#if pitCompletion.status === "done"}
                        <div class="flex flex-row gap-0.5 items-center text-green-300">
                            <CheckCircleIcon weight="bold" /> 
                            <p>{pitCompletion.answered}/{pitCompletion.total}</p>
                        </div>
                    {:else if pitCompletion.status === "incomplete"}
                        <div class="flex flex-row gap-0.5 items-center text-orange-400">
                            <DotsThreeCircleIcon weight="bold" /> 
                            <p>{pitCompletion.answered}/{pitCompletion.total}</p>
                        </div>
                    {:else}
                        <div class="flex flex-row gap-0.5 items-center text-red-400">
                            <XCircleIcon weight="bold" /> 
                            <p>{pitCompletion.answered}/{pitCompletion.total}</p>
                        </div>
                    {/if}
                    
                    <p class="font-bold">{pit.team_number}</p>
                    <p class="text-sm text-muted-foreground">{pit.nickname}</p>
                </div>

                <div class="flex flex-row gap-2">
                    <Button size="icon" variant="ghost" onclick={() => reportContentOpen = true}>
                        <FlagIcon weight="bold" />
                    </Button>

                    <Button size="icon" variant="ghost" onclick={() => expanded = !expanded}>
                        {#if expanded}
                            <CaretDownIcon weight="bold" />
                        {:else}
                            <CaretUpIcon weight="bold" />
                        {/if}
                    </Button>
                </div>
            </div>

            {#if expanded}
                <div class="flex flex-col gap-1 md:gap-2 items-start" transition:slide>
                    {#each pit_questions as question}
                        {#if question.field_type === "text"}
                            <TextQuestion pit={pit} question={question} answers={pit.answers.filter((answer) => answer.field_uuid === question.uuid)} user={user} />
                        {:else if question.field_type === "number"}
                            <NumberQuestion pit={pit} question={question} answers={pit.answers.filter((answer) => answer.field_uuid === question.uuid)} user={user} />
                        {:else if question.field_type === "boolean"}
                            <BooleanQuestion pit={pit} question={question} answers={pit.answers.filter((answer) => answer.field_uuid === question.uuid)} user={user} />
                        {:else if question.field_type === "choice"}
                            <ChoiceQuestion pit={pit} question={question} answers={pit.answers.filter((answer) => answer.field_uuid === question.uuid)} user={user} />
                        {:else if question.field_type === "image"}
                            <ImageQuestion pit={pit} question={question} answers={pit.answers.filter((answer) => answer.field_uuid === question.uuid)} user={user} />
                        {/if}
                    {/each}
                </div>
            {/if}
        </div>
    </Card.Content>
</Card.Root>

<CreateReportDialog type="team_pit" bind:open={reportContentOpen} contentName={`Pit for team ${pit.team_number}`} contentUuid={pit.uuid} />
