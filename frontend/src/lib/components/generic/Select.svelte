<!-- 
@component
Wrapper for the shadcn-svelte Select component, with automatic label and value handling

Props:
    - `items` (`T[]`) The choices for this select element
    - `selectedValue` (`string | undefined`) The value of the selected item
    - `selected` (`T | undefined`) The selected object from the items array
    - `label` (`string`) The label to display on the select element
    - `selectPrompt` (`string`) The label to display when no items are selected
-->
<script lang="ts" generics="T extends { label: string; value: string }">
    import * as Select from "#lib/components/ui/select/index.ts";

    interface Props {
        items: T[],
        selectedValue: string | undefined,
        selected: T | undefined,
        label: string,
        selectPrompt: string
    }
    let { items, selectedValue = $bindable(), selected = $bindable(), label, selectPrompt }: Props = $props();

    let selectedLabel = $derived(items.find((i) => selectedValue == i.value)?.label ?? selectPrompt);

    $effect(() => {
        selected = items.find((i) => i.value == selectedValue);
    });
</script>

<Select.Root type="single" bind:value={selectedValue} >
    <Select.Trigger>
        {selectedLabel}
    </Select.Trigger>
    <Select.Content>
        <Select.Label>{label}</Select.Label>
            {#each items as item}
                <Select.Item value={item.value} label={item.label}>
                    {item.label}
                </Select.Item>
            {/each}
    </Select.Content>
</Select.Root>