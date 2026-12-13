"use client";

import { ChevronsUpDown } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import {
  FieldValues,
  UseControllerReturn,
} from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib";

type ComboboxPinnedOption = {
  /** The value that the form saves, for example "Other". */
  value: string;
  /** The text in the menu and on the button, for example "My school is not listed (Other)". */
  label: string;
};

type ComboboxProps<T extends FieldValues = FieldValues> = {
  options: string[];
  placeholder: string;
  emptyText: string;
  searchPlaceholder: string;
  minSearchLength: number;
  maxResults: number;
  /**
   * An option that shows below a divider when no search results show: before the search starts and
   * when nothing matches. While results show, it appears only if it matches the search, like any option.
   */
  pinnedOption?: ComboboxPinnedOption;
} & Pick<UseControllerReturn<T>, "field" | "fieldState">;

const Combobox = <T extends FieldValues>({
  options,
  placeholder,
  field,
  fieldState,
  emptyText,
  searchPlaceholder,
  minSearchLength,
  maxResults,
  pinnedOption,
}: ComboboxProps<T>) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  // The highlighted menu item. cmdk highlights the first item by itself; with a pinned option, the
  // component controls the highlight, so the pinned item is not highlighted before a search starts
  // (and Enter does not pick it by accident).
  const [highlightedValue, setHighlightedValue] =
    useState("");
  // Refs, not state: cmdk calls the handlers below right after a change, before a new render.
  const isSearchTooShortRef = useRef(minSearchLength > 0);
  // True after the user moves the pointer over the menu or uses a navigation key.
  const hasNavigatedRef = useRef(false);

  const resetHighlight = () => {
    hasNavigatedRef.current = false;
    setHighlightedValue("");
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    isSearchTooShortRef.current =
      minSearchLength > 0 && value.length < minSearchLength;
    if (isSearchTooShortRef.current) {
      resetHighlight();
    }
  };

  // Before a search starts, ignore cmdk's automatic highlight until the user navigates.
  const handleHighlightChange = (value: string) => {
    if (
      isSearchTooShortRef.current &&
      !hasNavigatedRef.current
    ) {
      return;
    }
    setHighlightedValue(value);
  };

  const handleMenuKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>
  ) => {
    const isNavigationKey =
      ["ArrowDown", "ArrowUp", "Home", "End"].includes(
        event.key
      ) ||
      // cmdk also moves with Ctrl+N/J (down) and Ctrl+P/K (up).
      (event.ctrlKey &&
        ["n", "j", "p", "k"].includes(event.key));
    if (isNavigationKey) {
      hasNavigatedRef.current = true;
    }
  };

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen) {
      resetHighlight();
    }
  };

  const filteredOptions = useMemo(() => {
    const searchLower = search.toLowerCase().trim();

    if (searchLower.length < minSearchLength) {
      return options.slice(0, maxResults);
    }

    return options
      .filter((option) =>
        option.toLowerCase().includes(searchLower)
      )
      .slice(0, maxResults);
  }, [options, search, minSearchLength, maxResults]);

  const handleSelect = (value: string) => {
    field.onChange(value);
    setOpen(false);
    handleSearchChange("");
  };

  const isSearchTooShort =
    minSearchLength > 0 && search.length < minSearchLength;
  const message = isSearchTooShort
    ? `Type ${minSearchLength} or more characters to search`
    : filteredOptions.length === 0
      ? emptyText
      : null;

  const buttonText =
    pinnedOption && field.value === pinnedOption.value
      ? pinnedOption.label
      : field.value || placeholder;

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        id={field.name}
        aria-invalid={fieldState.invalid}
        asChild
      >
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn(
            "w-full justify-between bg-background hover:bg-background",
            field.value
              ? "text-foreground hover:text-foreground"
              : "text-muted-foreground hover:text-muted-foreground"
          )}
        >
          {buttonText}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-(--radix-popover-trigger-width) p-0"
        align="start"
      >
        <Command
          shouldFilter={false}
          value={
            pinnedOption ? highlightedValue : undefined
          }
          onValueChange={
            pinnedOption ? handleHighlightChange : undefined
          }
          onKeyDown={handleMenuKeyDown}
          // Capture phase: runs before cmdk highlights the item under the pointer.
          onPointerMoveCapture={() => {
            hasNavigatedRef.current = true;
          }}
        >
          <CommandInput
            placeholder={searchPlaceholder}
            value={search}
            onValueChange={handleSearchChange}
            className="h-9"
          />
          <CommandList>
            {message && pinnedOption ? (
              <>
                {/* cmdk hides CommandEmpty while any item shows, and the pinned item shows
                    here, so show the message as plain text with the same style. */}
                <div className="py-6 text-center text-sm">
                  {message}
                </div>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem
                    value={pinnedOption.value}
                    onSelect={() =>
                      handleSelect(pinnedOption.value)
                    }
                  >
                    {pinnedOption.label}
                  </CommandItem>
                </CommandGroup>
              </>
            ) : message ? (
              <CommandEmpty>{message}</CommandEmpty>
            ) : (
              <CommandGroup>
                {filteredOptions.map((option) => (
                  <CommandItem
                    key={option}
                    value={option}
                    onSelect={() => handleSelect(option)}
                  >
                    {option}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

export default Combobox;
