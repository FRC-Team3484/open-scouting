<script lang="ts">
	import BooleanField from "./BooleanField.svelte";
	import ChoiceField from "./ChoiceField.svelte";
	import CoarseSmallNumberField from "./CoarseSmallNumberField.svelte";
	import type { NestableScoutingField } from "./FieldsManager.svelte";
	import LargeNumberField from "./LargeNumberField.svelte";
	import MultipleChoiceField from "./MultipleChoiceField.svelte";
	import Section from "./Section.svelte";
	import SmallNumberField from "./SmallNumberField.svelte";
	import StringField from "./StringField.svelte";

    interface Props {
        field: NestableScoutingField
        fields: NestableScoutingField[]
        editable: boolean
        getStructure: () => void
        updateOrders: () => Promise<void>
    }
    let { field, fields, editable, getStructure, updateOrders }: Props = $props();
</script>

<div>
    {#if field.field_type === "string"}
        <StringField field={field} editable={editable} getFields={getStructure}/>
    {:else if field.field_type === "large_number"}
        <LargeNumberField field={field} editable={editable} getFields={getStructure}/>
    {:else if field.field_type === "small_number"}
        <SmallNumberField field={field} editable={editable} getFields={getStructure}/>
    {:else if field.field_type === "coarse_small_number"}
        <CoarseSmallNumberField field={field} editable={editable} getFields={getStructure}/>
    {:else if field.field_type === "boolean"}
        <BooleanField field={field} editable={editable} getFields={getStructure}/>
    {:else if field.field_type === "choice"}
        <ChoiceField field={field} editable={editable} getFields={getStructure}/>
    {:else if field.field_type === "multiple_choice"}
        <MultipleChoiceField field={field} editable={editable} getFields={getStructure}/>
    {:else if field.field_type === "section"}
        <Section
            bind:field={fields[fields.indexOf(field)]}
            editable={editable}
            getFields={getStructure}
            updateOrders={updateOrders}
        />
    {/if}
</div>