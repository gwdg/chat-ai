
import { useState, useMemo, useEffect, useRef, memo, useId } from "react";
import Tooltip from "../Others/Tooltip";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react'
import { useTranslation } from "react-i18next";
import { useBrand } from "../../config/BrandProvider";
import { localizeBrandValue } from "../../config/brands";

import {
  faChevronDown, faChevronRight, faFolder, faList, faTableCells, faMagnifyingGlass, faBrain,
  faImage, faVideo, faCircleDot, faTriangleExclamation,
  faShieldHalved,
  faMicrophone
} from '@fortawesome/free-solid-svg-icons'

import { faCalendar, faRectangleList } from '@fortawesome/free-regular-svg-icons'

import DemandIndicator from "./DemandIndicator";
import E2eeLock from "../Others/E2eeLock";
import { isExternalModel } from "../../utils/modelExternality";
import { modelSupportsReasoning } from "../../utils/modelCapabilities";
import useRovingFocusNavigation from "../../hooks/useRovingFocusNavigation";

import type { ExtendedModelInfo } from "../../types/models";

import {
  faArrowUpAZ,
  faCircleInfo
} from "@fortawesome/free-solid-svg-icons";
const sortOptions = [
  { value: "name-asc", label: "Name (A→Z)" },
  { value: "name-desc", label: "Name (Z→A)" },
  { value: "date-desc", label: "Release (new→old)" },
  { value: "date-asc", label: "Release (old→new)" },
  { value: "params-desc", label: "Params (high→low)" },
  { value: "params-asc", label: "Params (low→high)" },
  { value: "context-desc", label: "Context (high→low)" },
  { value: "context-asc", label: "Context (low→high)" },
];

export default function ModelSelectorSimple({ selectedModel, modelsData, onChange, inHeader = false, listOnly = false, autoFocusSearch = false, onSelected }: { selectedModel: Object | undefined, modelsData: ExtendedModelInfo[], onChange?: (model: ExtendedModelInfo) => void, inHeader?: boolean, listOnly?: boolean, autoFocusSearch?: boolean, onSelected?: () => void }) {

  const { t, i18n } = useTranslation();
  const { brand } = useBrand();
  const modelsDocsUrl = localizeBrandValue(brand?.links?.models, i18n.language);
  const [searchQuery, setSearchQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [resultViewMode, setResultViewMode] = useState("list"); // list, expanded, grid
  const [sortBy, setSortBy] = useState("name-asc"); // name-asc, name-desc, date-asc, date-desc, params-asc, params-desc
  const [openGroups, setOpenGroups] = useState({}); // folders start closed

  // Dropdown close on click outside logic
  const dropdownRef = useRef(null);
  const triggerRef = useRef(null);
  const searchRef = useRef(null);
  const resultsRef = useRef(null);
  const panelId = useId();
  const hintId = useId();
  useEffect(() => {
    if (listOnly) {
      if (autoFocusSearch) searchRef.current?.focus();
      return;
    }
    if (dropdownOpen) searchRef.current?.focus();
  }, [dropdownOpen, listOnly, autoFocusSearch]);
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false); // close dropdown
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const filteredModelsList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (modelsData === undefined || modelsData.length === 0) {
      return [];
    }
    let result = modelsData.slice(); // copy list

    if (q && q !== "") {
      result = modelsData.filter((m) =>
        m.name.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.input.some(input => input.toLowerCase().includes(q)) ||
        m.output.some(output => output.toLowerCase().includes(q))
      );
    }
    const digitsOnly = str => parseFloat(str ? str.replace(/\D/g, "") : 0);
    // Apply sorting based on sortOption
    switch (sortBy) {
      case "name-asc":
        result = result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "name-desc":
        result = result.sort((a, b) => b.name.localeCompare(a.name));
        break;
      case "date-asc":
        result = result.sort((a, b) => Date.parse(a.releaseDate) - Date.parse(b.releaseDate));
        break;
      case "date-desc":
        result = result.sort((a, b) => Date.parse(b.releaseDate) - Date.parse(a.releaseDate));
        break;
      case "params-asc":
        result = result.sort((a, b) => digitsOnly(a.numParameters) - digitsOnly(b.numParameters));
        break;
      case "params-desc":
        result = result.sort((a, b) => digitsOnly(b.numParameters) - digitsOnly(a.numParameters));
        break;
      case "context-asc":
        result = result.sort((a, b) => digitsOnly(a.contextLength) - digitsOnly(b.contextLength));
        break;
      case "context-desc":
        result = result.sort((a, b) => digitsOnly(b.contextLength) - digitsOnly(a.contextLength));
        break;
    }
    return result;
  }, [searchQuery, modelsData, sortBy]);

  // Group models into subfolders by the first word of their name.
  // While a search query is active the list stays flat so that search
  // still matches against every model name.
  const isSearching = searchQuery.trim() !== "";

  const closePicker = (restoreFocus = false) => {
    setDropdownOpen(false);
    if (restoreFocus) {
      (triggerRef.current || searchRef.current)?.focus();
    }
  };

  const chooseModel = (model: ExtendedModelInfo) => {
    onChange?.(model);
    closePicker(!listOnly);
    onSelected?.();
  };

  const handleSearchEnter = () => {
    if (isSearching && filteredModelsList[0]) {
      chooseModel(filteredModelsList[0]);
    }
  };

  const handlePanelKeyDown = useRovingFocusNavigation({
    containerRef: resultsRef,
    searchRef,
    onEscape: () => closePicker(true),
    onSearchEnter: handleSearchEnter,
  });

  const groupedModels = useMemo(() => {
    if (isSearching) return null;
    const groups = new Map();
    for (const m of filteredModelsList) {
      const key = (m.name || "").trim().split(/\s+/)[0] || "Other";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(m);
    }
    return Array.from(groups.entries())
      .sort((a, b) => {
        const aFolder = a[1].length > 1;
        const bFolder = b[1].length > 1;
        if (aFolder !== bFolder) return aFolder ? -1 : 1;
        return a[0].localeCompare(b[0]);
      })
      .map(([key, models]) => ({ key, models }));
  }, [filteredModelsList, isSearching]);

  const toggleGroup = (key: string) =>
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));

  const GroupHeader = memo(({ group }: { group: { key: string, models: ExtendedModelInfo[] } }) => {
    const open = !!openGroups[group.key];
    return (
      <button
        type="button"
        onClick={() => toggleGroup(group.key)}
        data-roving-item
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-2 py-1 text-left cursor-pointer hover:bg-base-200 rounded-2xl border border-base-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <FontAwesomeIcon icon={open ? faChevronDown : faChevronRight} className="text-[10px]" />
        <FontAwesomeIcon icon={faFolder} className="text-accent" />
        <span className="font-medium">{group.key}</span>
        <span className="ml-auto text-[10px] font-normal text-base-content/70">
          {group.models.length}
        </span>
      </button>
    );
  });

  const SecureIndicator = memo(({ external }: { external: boolean }) => {
    return (
      <>
        {external == true ? (
          <Tooltip text={"External Model"}>
            <FontAwesomeIcon icon={faTriangleExclamation} className="text-warning" />
          </Tooltip>

        ) : (
          <Tooltip text={"Internal Model"}>
            <FontAwesomeIcon icon={faShieldHalved} className="text-success" />
          </Tooltip>
        )}
      </>
    );
  });

  const Chip = memo(({ text, colorPreset }: { text: string | undefined, colorPreset?: string }) => {
    let color = "badge badge-sm badge-accent"
    switch (colorPreset) {
      case "orange":
        color = "badge badge-sm badge-warning";
        break;
      case "green":
        color = "badge badge-sm badge-success";
        break;
    }
    return (
      <span className={color}>
        {/** If text is empty, show a dash "-" **/}
        {text && text !== "" ? text : "-"}
      </span>
    );
  });

  // use memo to not rerender on search input
  const ListElement = memo(({ idx, model, selected, onClick }: { idx: number, model: ExtendedModelInfo, selected: boolean, onClick: () => void }) => {
    return (
      <button
        type="button"
        onClick={onClick}
        data-index={idx} data-id={model.id}
        data-roving-item
        aria-label={model.company ? `${model.name}, ${model.company}` : model.name}
        aria-current={selected ? "true" : undefined}
        className="item w-full cursor-pointer px-2 py-1 text-left hover:bg-base-200 rounded-2xl border border-base-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <div className="flex flex-wrap justify-between gap-1 min-w-0">
          <div className="flex items-center md:gap-2 gap-1 min-w-0">
            <div className="pl-1 shrink-0">
              <DemandIndicator demand={model.demand} status={model?.status} />
            </div>
            <span className="font-medium truncate min-w-0">{model.name}</span>
            <E2eeLock modelId={model.id} size={12} />
            <SecureIndicator external={isExternalModel(model)} />
            <Chip text={model.company} />

          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-[6rem_6rem_4.5rem] items-center">
            <span className="text-xs text-base-content/70">
              <FontAwesomeIcon icon={faCalendar} className="mr-1" />
              {model.releaseDate && model.releaseDate !== "" ? model.releaseDate : "-"}
            </span>
            <span className="text-xs text-base-content/70">
              <FontAwesomeIcon icon={faCircleDot} className="mr-1" />
              Context {model.contextLength && model.contextLength !== "" ? model.contextLength : "-"}
            </span>
            {/*
            <span className="text-xs text-base-content/70">
              <FontAwesomeIcon icon={faHashtag} className="mr-1" />
              Param {model.numParameters && model.numParameters !== "" ? model.numParameters : "-"}
            </span>*/}
            <div className="flex items-center gap-1 text-accent">
              {model.input.includes("image") && <Tooltip text={"Image Input"}><FontAwesomeIcon icon={faImage} /></Tooltip>}
              {model.input.includes("video") && <Tooltip text={"Video Input"}><FontAwesomeIcon icon={faVideo} /></Tooltip>}
              {model.input.includes("audio") && <Tooltip text={"Audio Input"}><FontAwesomeIcon icon={faMicrophone} /></Tooltip>}
              {modelSupportsReasoning(model) && <Tooltip text={"Thinking"}><FontAwesomeIcon icon={faBrain} /></Tooltip>}
              
            </div>
          </div>
        </div>
      </button>
    );
  });

  const ExtendedListElement = memo(({ idx, model, selected, onClick }: { idx: number, model: ExtendedModelInfo, selected: boolean, onClick: () => void }) => {
    return (
      <button
        type="button"
        onClick={onClick}
        data-index={idx} data-id={model.id}
        data-roving-item
        aria-label={model.company ? `${model.name}, ${model.company}` : model.name}
        aria-current={selected ? "true" : undefined}
        className="item w-full cursor-pointer px-4 py-3 text-left hover:bg-base-200 rounded-2xl border border-base-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <div className="flex items-center md:gap-2 gap-1">
          <div className="pl-1">
            <DemandIndicator demand={model.demand} status={model?.status} />
          </div>
          <span className="font-medium">{model.name}</span>
          <E2eeLock modelId={model.id} size={12} />
          <SecureIndicator external={isExternalModel(model)} />
          <span className="text-xs text-base-content/70">
            <FontAwesomeIcon icon={faCalendar} className="mr-1" />
            {model.releaseDate && model.releaseDate !== "" ? model.releaseDate : "-"}
          </span>

        </div>
        <div className="flex items-center gap-2 mt-1">
          <Chip text={model.company} />

          <span className="text-xs text-base-content/70">
            <FontAwesomeIcon icon={faCircleDot} className="mr-1" />
            Context {model.contextLength && model.contextLength !== "" ? model.contextLength : "-"}
          </span>
          <div className="flex items-center gap-1 text-accent">
            {model.input.includes("image") && <Tooltip text={"Image Input"}><FontAwesomeIcon icon={faImage} /></Tooltip>}
            {model.input.includes("video") && <Tooltip text={"Video Input"}><FontAwesomeIcon icon={faVideo} /></Tooltip>}
            {model.input.includes("audio") && <Tooltip text={"Audio Input"}><FontAwesomeIcon icon={faMicrophone} /></Tooltip>}
            {modelSupportsReasoning(model) && <Tooltip text={"Thinking"}><FontAwesomeIcon icon={faBrain} /></Tooltip>}
          </div>
          {/*
            <span className="text-xs text-base-content/70">
              <FontAwesomeIcon icon={faHashtag} className="mr-1" />
              Param {model.numParameters && model.numParameters !== "" ? model.numParameters : "-"}
            </span>*/}

        </div>
        <p className="mt-2 text-sm text-base-content">{model.description}</p>

      </button>
    );
  });

  const GridElement = memo(({ idx, model, selected, onClick }: { idx: number, model: ExtendedModelInfo, selected: boolean, onClick: () => void }) => {
    return (
      <button
        type="button"
        onClick={onClick}
        data-index={idx} data-id={model.id}
        data-roving-item
        aria-label={model.company ? `${model.name}, ${model.company}` : model.name}
        aria-current={selected ? "true" : undefined}
        className="group w-full rounded-2xl border border-base-300 p-3 h-full text-left hover:bg-base-200 hover:shadow-md transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary flex flex-col justify-between"
      >
        <div className="grid grid-cols-[1fr_auto] gap-2 items-start">
          <div className="">

            <div className="font-semibold tracking-tight">
              <span className="pr-1">
                <SecureIndicator external={isExternalModel(model)} />
              </span>
              {model.name}
              <E2eeLock modelId={model.id} size={12} className="ml-1" />
            </div>
            <Chip text={model.company} />

          </div>
          <DemandIndicator demand={model.demand} status={model?.status} />
        </div>
        <div className="mt-2 text-sm text-base-content flex flex-wrap gap-x-1 justify-between">
          <div className="flex items-center gap-x-3">
            <span className="flex items-center">
              <FontAwesomeIcon icon={faCircleDot} className="mr-1" />
              Context {model.contextLength && model.contextLength !== "" ? model.contextLength : "-"}
            </span>
            {/*
            <span className="flex items-center">
              <FontAwesomeIcon icon={faLayerGroup} className="mr-1" />
              Param {model.numParameters && model.numParameters !== "" ? model.numParameters : "-"}
            </span>*/}
          </div>
          <div className="flex items-center gap-1">
            {modelSupportsReasoning(model) && (
              <Tooltip text={"Thinking"}>
                <div className="text-accent size-9 inline-grid place-items-center rounded-xl border border-base-300" aria-label="Text input">
                  <FontAwesomeIcon icon={faBrain} />
                </div>
              </Tooltip>
            )}
            {model.input.includes("image") && (
              <Tooltip text={"Image Input"}>
                <div className="text-accent size-9 inline-grid place-items-center rounded-xl border border-base-300" aria-label="Text input">
                  <FontAwesomeIcon icon={faImage} />
                </div>
              </Tooltip>
            )}
            {model.input.includes("video") && (
              <Tooltip text={"Video Input"}>
                <div className="text-accent size-9 inline-grid place-items-center rounded-xl border border-base-300" aria-label="Text input">
                  <FontAwesomeIcon icon={faVideo} />
                </div>
              </Tooltip>
            )}
            {model.input.includes("audio") && (
              <Tooltip text={"Audio Input"}>
                <div className="text-accent size-9 inline-grid place-items-center rounded-xl border border-base-300" aria-label="Text input">
                  <FontAwesomeIcon icon={faMicrophone} />
                </div>
              </Tooltip>
            )}
          </div>
        </div>

      </button>
    )
  });

  return (

    <div ref={dropdownRef} className="w-full relative">



      {/** Trigger/Input — suppressed when the caller supplies its own **/}
      {!listOnly && (
      <button
        type="button"
        ref={triggerRef}
        onClick={() => setDropdownOpen(!dropdownOpen)}
        aria-expanded={dropdownOpen}
        aria-controls={panelId}
        onKeyDown={(event) => {
          if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
          event.preventDefault();
          if (dropdownOpen) searchRef.current?.focus();
          else setDropdownOpen(true);
        }}
        className={`${inHeader ? "h-11 min-h-0 px-2 py-1.5" : "h-13 min-h-[4rem] px-3 py-2.5"} w-full text-left desktop:w-full border border-base-300 rounded-2xl shadow-md bg-base-100 shadow-sm hover:border-primary/60 focus:ring-2 focus:ring-primary/30`}>
        
        {/** Selected Model View **/}
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="pl-2 shrink-0">
              <DemandIndicator demand={selectedModel?.demand} status={selectedModel?.status} />
            </div>
            <span className="font-medium truncate min-w-0">{selectedModel?.name}</span>
            <E2eeLock modelId={selectedModel?.id} size={13} />
            {isExternalModel(selectedModel) && (<Chip text={"External"} colorPreset={"orange"} />)}
            <Chip text={selectedModel?.company} />
            <span className="text-xs text-base-content/70 hidden sm:inline-block shrink-0">
              <FontAwesomeIcon icon={faCalendar} />
              {selectedModel?.releaseDate}
            </span>
            <span className="text-xs text-base-content/70 hidden sm:inline-block shrink-0">
              <FontAwesomeIcon icon={faCircleDot} className="mr-1" />
              Context {selectedModel?.contextLength !== "" ? selectedModel?.contextLength : "-"}
            </span>
            {/*
            <span className="text-xs text-base-content/70 hidden sm:inline-block">
              <FontAwesomeIcon icon={faLayerGroup} className="mr-1" />
              Param {selectedModel?.numParameters !== "" ? selectedModel?.numParameters : "-"}
            </span>*/}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* A phone has no room for the capability icons beside the model
                name; keep them from pushing the trigger wider than the screen. */}
            <div className="ml-2 hidden items-center gap-1 text-accent sm:flex">
              {selectedModel?.input.includes("image") && <Tooltip text={"Image Input"}><FontAwesomeIcon icon={faImage} /></Tooltip>}
              {selectedModel?.input.includes("video") && <Tooltip text={"Video Input"}><FontAwesomeIcon icon={faVideo} /></Tooltip>}
              {modelSupportsReasoning(selectedModel) && <Tooltip text={"Thinking"}><FontAwesomeIcon icon={faBrain} /></Tooltip>}

            </div>
            <FontAwesomeIcon icon={faChevronDown} />
          </div>
        </div>

      </button>
      )}

      {/** Dropdown Panel — rendered inline when there is no trigger **/}
      <div
        id={panelId}
        role="region"
        aria-label={t("model_selector.choose_model")}
        onKeyDown={handlePanelKeyDown}
        className={listOnly
          ? "bg-base-100 w-full rounded-2xl pb-2"
          : `${dropdownOpen ? "" : "hidden"} ${inHeader
            ? "fixed left-2 right-2 top-14 mt-1 z-50 w-auto"
            : "absolute mt-1 w-full min-w-[22rem] max-w-[calc(100vw-1rem)]"} bg-base-100 rounded-2xl border border-base-300 shadow-2xl dark:shadow-dark pb-4`}>

        <div className="px-4 pt-4 pb-2">
          <div className="flex items-center gap-2 rounded-xl border border-base-300 bg-base-200 px-3 py-2 text-xs text-base-content/70">
            <FontAwesomeIcon icon={faCircleInfo} className="text-accent" />
            <span>
              {t("model_selector.docs_hint_text")}{" "}
              <a
                className="text-accent underline font-medium"
                href={modelsDocsUrl}
                target="_blank"
                rel="noreferrer noopener"
              >
                {t("model_selector.docs_hint_link")}
              </a>
            </span>
          </div>
        </div>
        {/** Search Controls **/}
        <div className="text-sm flex items-center gap-2 p-2 border-b border-base-300 to-white">
          <div className="relative flex-1">
            <FontAwesomeIcon icon={faMagnifyingGlass} className="absolute left-3 top-1/2 -translate-y-1/2 text-base-content/70" />
            <input
              ref={searchRef}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              type="text" placeholder="Search models…" aria-label={t("model_selector.search_models")}
              aria-describedby={hintId}
              autoComplete="off" className="input w-full pl-9 text-sm" />
            <p id={hintId} className="sr-only">{t("model_selector.keyboard_hint")}</p>
          </div>

          {/** View tabs (kept; default is List) **/}
          <div className=" rounded-xl border border-base-300 overflow-hidden" role="group" aria-label={t("model_selector.view_mode")}>
            <button
              type="button"
              onClick={() => setResultViewMode("list")}
              data-view="simple" className="view-btn px-3 py-2 text-sm hover:bg-accent/30 aria-pressed:bg-accent aria-pressed:text-white" aria-label={t("model_selector.view_list")} aria-pressed={resultViewMode === "list"} title={t("model_selector.view_list")}>
              <FontAwesomeIcon icon={faList} />
            </button>
            <button
              type="button"
              onClick={() => setResultViewMode("extended")}
              data-view="extended" className="view-btn px-3 py-2 text-sm hover:bg-accent/30 aria-pressed:bg-accent aria-pressed:text-white" aria-label={t("model_selector.view_extended")} aria-pressed={resultViewMode === "extended"} title={t("model_selector.view_extended")}>
              <FontAwesomeIcon icon={faRectangleList} />
            </button>
            <button
              type="button"
              onClick={() => setResultViewMode("grid")}
              data-view="grid" className="view-btn px-3 py-2 text-sm hover:bg-accent/30 aria-pressed:bg-accent aria-pressed:text-white" aria-label={t("model_selector.view_grid")} aria-pressed={resultViewMode === "grid"} title={t("model_selector.view_grid")}>
              <FontAwesomeIcon icon={faTableCells} />
            </button>
          </div>

          {/** Grouping 
          <div className="hidden sm:flex items-center gap-2 ml-1" title="Group by family">
            <FontAwesomeIcon icon={faLayerGroup} className="text-base-content/70" />
            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input id="group-toggle" type="checkbox" className="sr-only peer" checked={false} />
              <div className="w-11 h-6 bg-base-300 rounded-full transition-colors peer-checked:bg-primary"></div>
              <div className="absolute left-0.5 top-0.5 w-5 h-5 bg-base-100 rounded-full shadow peer-checked:translate-x-5 transition-transform"></div>
            </label>
          </div>**/}

          {/** Filter 
          <Menu as="div" className="relative inline-block text-left ">

            <MenuButton className="h-10 inline-flex w-full justify-between items-center rounded-xl border border-base-300 bg-base-100 px-3 py-2 text-sm font-medium text-base-content/70 shadow-sm hover:bg-base-200 focus:outline-none focus:ring-2 focus:ring-primary/40">
              <FontAwesomeIcon size="sm" icon={faFilter} />
            </MenuButton>

            <MenuItems className="absolute right-0 mt-2 w-40 origin-top-right rounded-xl bg-base-100 shadow-lg ring-1 ring-black/5 focus:outline-none z-50">
              <MenuItem >
                <label className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-base-200 cursor-pointer" onClick={(event)=>{event.preventDefault()}}>
                  <input type="checkbox" className="filter-out" data-out="thought" checked /> Fast
                </label>
              </MenuItem>
              <MenuItem>
                <label className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-base-200 cursor-pointer">
                  <input type="checkbox" className="filter-out" data-out="thought" /> Reasoning
                </label>
              </MenuItem>

            </MenuItems>
          </Menu>**/}

          {/** Sort **/}
          <Menu as="div" className="relative inline-block text-left">
            
            <MenuButton aria-label={t("model_selector.sort_models")} className="inline-flex w-full justify-between items-center rounded-xl border border-base-300 bg-base-100 px-3 py-2 text-sm font-medium text-base-content/70 shadow-sm hover:bg-base-200 focus:outline-none focus:ring-2 focus:ring-primary/40">
              <span className="hidden sm:block">
                {sortOptions.find((opt) => opt.value === sortBy)?.label || "Sort by"}
                <FontAwesomeIcon size="sm" icon={faChevronDown} />
              </span>
              <span className="sm:hidden">
                <FontAwesomeIcon icon={faArrowUpAZ} className="ml-1" />
              </span>
            </MenuButton>

            <MenuItems className="absolute right-0 mt-2 w-40 origin-top-right rounded-xl bg-base-100 shadow-lg ring-1 ring-black/5 focus:outline-none z-50">
              <div className="py-1">
                {sortOptions.map((option) => (
                  <MenuItem key={option.value}>
                    {({ close }) => (
                      <button
                        onClick={() => {setSortBy(option.value); close()}}
                        className="data-focus:bg-accent/10 dark:data-focus:bg-secondary rounded-xl text-base-content block w-full px-4 py-2 text-left text-sm"
                      >
                        {option.label}

                      </button>
                    )}
                  </MenuItem>
                ))}
              </div>
            </MenuItems>
          </Menu>
        </div>

        {/** Results List **/}
        <div ref={resultsRef} id="model-listbox" role="group" aria-label={t("model_selector.models")} className="max-h-110 overflow-auto px-2">
          {resultViewMode === 'list' && (
            <div className="rounded-xl overflow-hidden grid gap-1 py-2">
              {groupedModels ? (
                groupedModels.map((group) => (
                  <div key={group.key}>
                    {group.models.length <= 1 ? (
                      <ListElement
                        key={group.models[0].id} idx={0} model={group.models[0]}
                        selected={selectedModel?.id === group.models[0].id}
                        onClick={() => chooseModel(group.models[0])} />
                    ) : (
                      <>
                        <GroupHeader group={group} />
                        {openGroups[group.key] && group.models.map((m, idx) => (
                          <ListElement
                            key={m.id} idx={idx} model={m}
                            selected={selectedModel?.id === m.id}
                            onClick={() => chooseModel(m)} />
                        ))}
                      </>
                    )}
                  </div>
                ))
              ) : (
                filteredModelsList.map((m, idx) => (
                  <ListElement
                    key={m.id} idx={idx} model={m}
                    selected={selectedModel?.id === m.id}
                    onClick={() => chooseModel(m)} />
                ))
              )}
            </div>
          )}
          {resultViewMode === 'extended' && (
            <div className="rounded-xl overflow-hidden grid gap-1 py-2">
              {groupedModels ? (
                groupedModels.map((group) => (
                  <div key={group.key}>
                    {group.models.length <= 1 ? (
                      <ExtendedListElement
                        key={group.models[0].id} idx={0} model={group.models[0]}
                        selected={selectedModel?.id === group.models[0].id}
                        onClick={() => chooseModel(group.models[0])} />
                    ) : (
                      <>
                        <GroupHeader group={group} />
                        {openGroups[group.key] && group.models.map((m, idx) => (
                          <ExtendedListElement
                            key={m.id} idx={idx} model={m}
                            selected={selectedModel?.id === m.id}
                            onClick={() => chooseModel(m)} />
                        ))}
                      </>
                    )}
                  </div>
                ))
              ) : (
                filteredModelsList.map((m, idx) => (
                  <ExtendedListElement
                    key={m.id} idx={idx} model={m}
                    selected={selectedModel?.id === m.id}
                    onClick={() => chooseModel(m)} />
                ))
              )}
            </div>
          )}

          {resultViewMode === 'grid' && (
            <div className="overflow-hidden grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 py-2">
              {filteredModelsList.map((m, idx) => (
                <span key={m.id} className="h-full">
                  <GridElement
                    idx={idx} model={m}
                    selected={selectedModel?.id === m.id}
                    onClick={() => chooseModel(m)} />
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
