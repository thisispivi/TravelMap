import "./Combobox.scss";

import {
  anchoredMenuStyle,
  MenuPosition,
  useAnchoredMenu,
} from "@travelmap/ui/hooks/useAnchoredMenu";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { classNames } from "@travelmap/ui/lib/classNames";
import { menuVariants } from "@travelmap/ui/lib/motion";
import {
  useCombobox,
  UseComboboxPropGetters,
  useMultipleSelection,
} from "downshift";
import { domAnimation, LazyMotion, m } from "framer-motion";
import Fuse, { IFuseOptions } from "fuse.js";
import { ReactNode, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * One choice in a combobox.
 * @property {string} [hint] - Secondary text shown after the label
 * @property {ReactNode} [icon] - Small circular icon shown before the label, takes priority over iconUrl
 * @property {string} [iconUrl] - Small circular image shown before the label
 * @property {string} label - Display text
 * @property {string} value - Underlying identifier
 */
export interface ComboboxOption {
  hint?: string;
  icon?: ReactNode;
  iconUrl?: string;
  label: string;
  value: string;
}

/** Fuzzy matching configuration for place and transport options. */
const FUSE_OPTIONS: IFuseOptions<ComboboxOption> = {
  ignoreLocation: true,
  keys: [
    { name: "label", weight: 3 },
    { name: "hint", weight: 1 },
    { name: "value", weight: 1 },
  ],
  threshold: 0.4,
};
const MAX_VISIBLE_OPTIONS = 100;

/**
 * Ranks options against a search term, falling back to the full list when the
 * term is empty. The index is built only for a search, so the many idle
 * comboboxes on a form cost nothing.
 * @param {ComboboxOption[]} options - Every available option
 * @param {string} term - The current search term
 * @returns {ComboboxOption[]} The options to display
 */
function search(options: ComboboxOption[], term: string): ComboboxOption[] {
  if (!term.trim()) return options.slice(0, MAX_VISIBLE_OPTIONS);
  /*
   * ponytail: rebuilt per keystroke, which is fine for a few hundred options;
   * keep one index per options list if a list ever reaches thousands.
   */
  return new Fuse(options, FUSE_OPTIONS)
    .search(term, { limit: MAX_VISIBLE_OPTIONS })
    .map((result) => result.item);
}

/**
 * OptionIcon component
 * Renders an option's leading icon: a custom node when given (e.g. a
 * transport-mode glyph), otherwise a circular image, otherwise an empty
 * placeholder so every row keeps the same leading space.
 * @component
 * @param {OptionIconProps} props
 * @param {ComboboxOption} props.option - The option whose icon to render
 * @returns {ReactNode} The icon slot
 */
function OptionIcon({ option }: OptionIconProps): ReactNode {
  if (option.icon) {
    return (
      <span className="combobox__icon combobox__icon--node">{option.icon}</span>
    );
  }
  return option.iconUrl ? (
    <img alt="" className="combobox__icon" src={option.iconUrl} />
  ) : (
    <span className="combobox__icon combobox__icon--none" />
  );
}

/**
 * Props for OptionIcon.
 * @property {ComboboxOption} option - The option whose icon to render
 */
interface OptionIconProps {
  option: ComboboxOption;
}

/**
 * OptionRow component
 * Renders one option's icon, label, and hint.
 * @component
 * @param {OptionRowProps} props
 * @param {ComboboxOption} props.option - The option to render
 * @returns {ReactNode} The option contents
 */
function OptionRow({ option }: OptionRowProps): ReactNode {
  return (
    <>
      <OptionIcon option={option} />
      <span className="combobox__option-label">{option.label}</span>
      {option.hint ? (
        <span className="combobox__option-hint">{option.hint}</span>
      ) : null}
    </>
  );
}

/**
 * Props for OptionRow.
 * @property {ComboboxOption} option - The option to render
 */
interface OptionRowProps {
  option: ComboboxOption;
}

/**
 * ComboboxMenu component
 * The floating option list, portalled out of the panel so no stacking context
 * can clip it or draw over it.
 * @component
 * @param {ComboboxMenuProps} props
 * @param {Element} props.container - Portal host in the same top layer as the control
 * @param {UseComboboxPropGetters<ComboboxOption>["getItemProps"]} props.getItemProps - Downshift's item props
 * @param {number} props.highlightedIndex - The option the keyboard is on
 * @param {boolean} props.isOpen - Whether the menu is shown
 * @param {object} props.menuProps - Downshift's menu props
 * @param {ComboboxOption[]} props.options - The options that match the input
 * @param {MenuPosition | null} props.position - Where to draw the menu
 * @param {string} [props.selectedValue] - The chosen value, marked in the list
 * @returns {ReactNode} The portalled menu
 */
function ComboboxMenu({
  container,
  getItemProps,
  highlightedIndex,
  isOpen,
  menuProps,
  options,
  position,
  selectedValue,
}: ComboboxMenuProps): ReactNode {
  const { t } = useLanguage(["editor"]);
  const isShown = isOpen && position !== null;
  return createPortal(
    <LazyMotion features={domAnimation}>
      {/* Downshift needs its menu ref attached on every render, so the element
          always exists and is hidden rather than unmounted while closed. */}
      <m.ul
        animate={isShown ? "animate" : "initial"}
        className={classNames(
          "combobox__menu",
          !isShown && "combobox__menu--hidden",
        )}
        initial="initial"
        style={position ? anchoredMenuStyle(position) : undefined}
        variants={menuVariants}
        {...menuProps}
      >
        {isShown ? (
          <>
            {options.map((option, index) => (
              <li
                className={classNames(
                  "combobox__option",
                  highlightedIndex === index && "combobox__option--highlighted",
                  option.value === selectedValue &&
                    "combobox__option--selected",
                )}
                key={option.value}
                {...getItemProps({ index, item: option })}
              >
                <OptionRow option={option} />
              </li>
            ))}
            {options.length === 0 ? (
              <li className="combobox__empty">{t("combobox.noMatches")}</li>
            ) : null}
          </>
        ) : null}
      </m.ul>
    </LazyMotion>,
    container,
  );
}

/**
 * Props for ComboboxMenu.
 * @property {Element} container - Portal host in the control's top layer
 * @property {UseComboboxPropGetters<ComboboxOption>["getItemProps"]} getItemProps - Downshift's item props
 * @property {number} highlightedIndex - The option the keyboard is on
 * @property {boolean} isOpen - Whether the menu is shown
 * @property {object} menuProps - Downshift's menu props
 * @property {ComboboxOption[]} options - The options that match the input
 * @property {MenuPosition | null} position - Where to draw the menu
 * @property {string} [selectedValue] - The chosen value, marked in the list
 */
interface ComboboxMenuProps {
  container: Element;
  getItemProps: UseComboboxPropGetters<ComboboxOption>["getItemProps"];
  highlightedIndex: number;
  isOpen: boolean;
  menuProps: Record<string, unknown>;
  options: ComboboxOption[];
  position: MenuPosition | null;
  selectedValue?: string;
}

/**
 * Combobox component
 * A searchable single-choice dropdown. Typing fuzzy-matches the options, so a
 * list of every country or city stays usable without scrolling.
 * @component
 * @param {ComboboxProps} props
 * @param {string} [props.emptyLabel] - Label for clearing the choice, omitted when absent
 * @param {string} [props.hint] - Guidance shown under the control
 * @param {string} props.label - Field label
 * @param {(value: string) => void} props.onChange - Selection callback
 * @param {ComboboxOption[]} props.options - Selectable options
 * @param {string} [props.placeholder] - Placeholder text
 * @param {string} props.value - Currently selected value
 * @returns {ReactNode} The searchable dropdown
 */
export function Combobox({
  emptyLabel,
  hint,
  label,
  onChange,
  options,
  placeholder,
  value,
}: ComboboxProps): ReactNode {
  const { t } = useLanguage(["editor"]);
  const controlRef = useRef<HTMLDivElement>(null);
  const items =
    emptyLabel === undefined
      ? options
      : [{ label: emptyLabel, value: "" }, ...options];
  const [term, setTerm] = useState("");
  const visible = search(items, term);
  const selected = items.find((option) => option.value === value) ?? null;
  const {
    getInputProps,
    getItemProps,
    getLabelProps,
    getMenuProps,
    getToggleButtonProps,
    highlightedIndex,
    isOpen,
  } = useCombobox({
    inputValue: term,
    items: visible,
    /*
     * Downshift compares items by identity unless told otherwise, and the
     * options are rebuilt on every render, so an unchanged selection would
     * read as a new one and update its state forever.
     */
    itemToKey: (option) => option?.value,
    itemToString: (option) => option?.label ?? "",
    onInputValueChange: ({ inputValue, type }) => {
      /* Typing is read from the field itself: this runs after a render, and would overwrite letters typed since. */
      if (type !== useCombobox.stateChangeTypes.InputChange)
        setTerm(inputValue ?? "");
    },
    onIsOpenChange: ({ isOpen: nextIsOpen }) => {
      if (!nextIsOpen) setTerm("");
    },
    onSelectedItemChange: ({ selectedItem }) => {
      if (selectedItem) onChange(selectedItem.value);
      setTerm("");
    },
    selectedItem: selected,
  });
  const { container, position } = useAnchoredMenu(controlRef, isOpen);
  const showSelectedIcon =
    Boolean(selected?.icon ?? selected?.iconUrl) && !isOpen;
  return (
    <div className="editor-field combobox">
      <label className="editor-field__label" {...getLabelProps()}>
        {label}
      </label>
      <div className="combobox__control" ref={controlRef}>
        {showSelectedIcon && selected ? <OptionIcon option={selected} /> : null}
        <input
          className={classNames(
            "editor-field__control",
            "combobox__input",
            showSelectedIcon && "combobox__input--with-icon",
          )}
          {...getInputProps({
            placeholder: isOpen
              ? t("combobox.typeToSearch")
              : (selected?.label ?? placeholder ?? t("combobox.select")),
            onChange: (event) => setTerm(event.currentTarget.value),
          })}
          value={isOpen ? term : (selected?.label ?? "")}
        />
        <button
          className="combobox__toggle"
          type="button"
          {...getToggleButtonProps({
            "aria-label": t("combobox.openOptions", { label }),
          })}
        >
          <span
            className={classNames(
              "combobox__caret",
              isOpen && "combobox__caret--open",
            )}
          />
        </button>
      </div>
      <ComboboxMenu
        container={container}
        getItemProps={getItemProps}
        highlightedIndex={highlightedIndex}
        isOpen={isOpen}
        menuProps={getMenuProps()}
        options={visible}
        position={position}
        selectedValue={value}
      />
      {hint ? <span className="editor-field__hint">{hint}</span> : null}
    </div>
  );
}

/**
 * Props for Combobox.
 * @property {string} [emptyLabel] - Label for clearing the choice, omitted when absent
 * @property {string} [hint] - Guidance shown under the control
 * @property {string} label - Field label
 * @property {(value: string) => void} onChange - Selection callback
 * @property {ComboboxOption[]} options - Selectable options
 * @property {string} [placeholder] - Placeholder text
 * @property {string} value - Currently selected value
 */
interface ComboboxProps {
  emptyLabel?: string;
  hint?: string;
  label: string;
  onChange: (value: string) => void;
  options: ComboboxOption[];
  placeholder?: string;
  value: string;
}

/**
 * MultiCombobox component
 * A searchable multiple-choice field. Choices become removable chips, which
 * keeps a long selection readable where a multi-select list would not.
 * @component
 * @param {MultiComboboxProps} props
 * @param {string} [props.hint] - Guidance shown under the control
 * @param {string} props.label - Field label
 * @param {(value: string[]) => void} props.onChange - Selection callback
 * @param {ComboboxOption[]} props.options - Selectable options
 * @param {string[]} props.value - Currently selected values
 * @returns {ReactNode} The searchable multi-select
 */
export function MultiCombobox({
  hint,
  label,
  onChange,
  options,
  value,
}: MultiComboboxProps): ReactNode {
  const { t } = useLanguage(["editor"]);
  const controlRef = useRef<HTMLDivElement>(null);
  const [term, setTerm] = useState("");
  const selectedItems = value
    .map((entry) => options.find((option) => option.value === entry))
    .filter((option): option is ComboboxOption => option !== undefined);
  const chosen = new Set(value);
  const available = options.filter((option) => !chosen.has(option.value));
  const visible = search(available, term);
  const { getDropdownProps, getSelectedItemProps, removeSelectedItem } =
    useMultipleSelection({
      itemToKey: (option) => option?.value,
      selectedItems,
    });
  const {
    getInputProps,
    getItemProps,
    getLabelProps,
    getMenuProps,
    highlightedIndex,
    isOpen,
  } = useCombobox({
    inputValue: term,
    items: visible,
    /*
     * Downshift compares items by identity unless told otherwise, and the
     * options are rebuilt on every render, so an unchanged selection would
     * read as a new one and update its state forever.
     */
    itemToKey: (option) => option?.value,
    itemToString: (option) => option?.label ?? "",
    onInputValueChange: ({ inputValue, type }) => {
      /* Typing is read from the field itself: this runs after a render, and would overwrite letters typed since. */
      if (type !== useCombobox.stateChangeTypes.InputChange)
        setTerm(inputValue ?? "");
    },
    onSelectedItemChange: ({ selectedItem }) => {
      if (!selectedItem) return;
      onChange([...value, selectedItem.value]);
      setTerm("");
    },
    selectedItem: null,
    stateReducer: (_state, { changes, type }) =>
      type === useCombobox.stateChangeTypes.ItemClick ||
      type === useCombobox.stateChangeTypes.InputKeyDownEnter
        ? { ...changes, highlightedIndex: 0, isOpen: true }
        : changes,
  });
  const { container, position } = useAnchoredMenu(controlRef, isOpen);

  /**
   * Drops one selection, keeping downshift's own bookkeeping in step.
   * @param {ComboboxOption} option - The option to remove
   * @returns {void}
   */
  function handleRemove(option: ComboboxOption): void {
    removeSelectedItem(option);
    onChange(value.filter((entry) => entry !== option.value));
  }
  return (
    <div className="editor-field combobox">
      <label className="editor-field__label" {...getLabelProps()}>
        {label}
      </label>
      {selectedItems.length > 0 ? (
        <ul className="combobox__chips">
          {selectedItems.map((option, index) => (
            <li
              className="combobox__chip"
              key={option.value}
              {...getSelectedItemProps({ index, selectedItem: option })}
            >
              {option.iconUrl ? (
                <img alt="" className="combobox__icon" src={option.iconUrl} />
              ) : null}
              {option.label}
              <button
                aria-label={t("combobox.removeChip", { label: option.label })}
                className="combobox__chip-remove"
                onClick={() => handleRemove(option)}
                type="button"
              >
                <span aria-hidden="true">×</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="combobox__control" ref={controlRef}>
        <input
          className="editor-field__control combobox__input"
          {...getInputProps({
            ...getDropdownProps({
              placeholder: t("combobox.typeToSearch"),
              preventKeyAction: isOpen,
            }),
            onChange: (event) => setTerm(event.currentTarget.value),
          })}
        />
      </div>
      <ComboboxMenu
        container={container}
        getItemProps={getItemProps}
        highlightedIndex={highlightedIndex}
        isOpen={isOpen}
        menuProps={getMenuProps()}
        options={visible}
        position={position}
      />
      {hint ? <span className="editor-field__hint">{hint}</span> : null}
    </div>
  );
}

/**
 * Props for MultiCombobox.
 * @property {string} [hint] - Guidance shown under the control
 * @property {string} label - Field label
 * @property {(value: string[]) => void} onChange - Selection callback
 * @property {ComboboxOption[]} options - Selectable options
 * @property {string[]} value - Currently selected values
 */
interface MultiComboboxProps {
  hint?: string;
  label: string;
  onChange: (value: string[]) => void;
  options: ComboboxOption[];
  value: string[];
}
