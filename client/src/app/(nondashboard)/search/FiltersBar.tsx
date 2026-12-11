import {
  FiltersState,
  setFilters,
  setViewMode,
  toggleFiltersFullOpen,
} from "@/state";
import { useAppSelector } from "@/state/redux";
import { usePathname, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { useGetNeighbourhoodsQuery } from "@/state/api";

import { debounce } from "lodash";
import { cleanParams, cn, formatEnumString, formatPriceValue } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Filter, Grid, List, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PropertyTypeIcons } from "@/lib/constants";

const FiltersBar = () => {
  const dispatch = useDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const filters = useAppSelector((state) => state.global.filters);
  const isFiltersFullOpen = useAppSelector(
    (state) => state.global.isFiltersFullOpen
  );
  const viewMode = useAppSelector((state) => state.global.viewMode);
  const {data: bairros = []} = useGetNeighbourhoodsQuery(filters.offer || "rent");
  const [searchInput, setSearchInput] = useState(filters.location);

  useEffect(() => { setSearchInput(filters.location); }, [filters.location]);

  const updateURL = debounce((newFilters: FiltersState) => {
    const cleanFilters = cleanParams(newFilters);
    const updatedSearchParams = new URLSearchParams();

    Object.entries(cleanFilters).forEach(([key, value]) => {
      updatedSearchParams.set(
        key,
        Array.isArray(value) ? value.join(",") : value.toString()
      );
    });

    router.push(`${pathname}?${updatedSearchParams.toString()}`);
  });

  const handleFilterChange = (
    key: string,
    value: any,
    isMin: boolean | null
  ) => {
    let newValue = value;

    if (key === "priceRange" || key === "squareFeet") {
      const currentArrayRange = [...filters[key]];
      if (isMin !== null) {
        const index = isMin ? 0 : 1;
        currentArrayRange[index] = value === "any" ? null : Number(value);
      }
      newValue = currentArrayRange;
    } else if (key === "coordinates") {
      newValue = value === "any" ? [0, 0] : value.map(Number);
    } else {
      newValue = value === "any" ? "any" : value;
    }

    const newFilters = { ...filters, [key]: newValue };
    if (key === "offer") {
      newFilters.priceRange = [null, null];
      newFilters.availableFrom = "any";
    }
    dispatch(setFilters(newFilters));
    updateURL(newFilters);
  };

  const handleLocationSearch = async () => {
    const location = searchInput.trim();
    const newFilters = { ...filters, location, coordinates: null };
    dispatch(setFilters(newFilters));
    updateURL(newFilters);
  };

  return (
    <div className="sc-tools">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 p-2">
        <select aria-label="Modalidade" className="rounded-xl border border-primary-400 px-3 py-2"
          value={filters.offer} onChange={e => handleFilterChange("offer", e.target.value, null)}>
          <option value="rent">Arrendar</option>
          <option value="sale">Comprar</option>
        </select>
        {/* Todos os filtros */}
        <Button
          variant="outline"
          className={cn(
            "gap-2 rounded-xl border-primary-400 hover:bg-primary-500 hover:text-primary-100",
            isFiltersFullOpen && "bg-primary-700 text-primary-100"
          )}
          aria-expanded={isFiltersFullOpen} onClick={() => dispatch(toggleFiltersFullOpen())}
        >
          <Filter className="w-4 h-4" />
          <span>{isFiltersFullOpen ? "Fechar filtros" : "Todos os filtros"}</span>
        </Button>

        {/* Search Location */}
        <div className="flex items-center">
          <datalist id="search-bairros">{bairros.map(name => <option key={name} value={name} />)}</datalist>
          <Input list="search-bairros"
            aria-label="Cidade ou bairro" onKeyDown={e => { if (e.key === "Enter") handleLocationSearch() }} placeholder="Cidade ou bairro"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-40 rounded-l-xl rounded-r-none border-primary-400 border-r-0"
          />
          <Button
            aria-label="Pesquisar localização"
              onClick={handleLocationSearch}
            className={`rounded-r-xl rounded-l-none border-l-none border-primary-400 shadow-none 
              border hover:bg-primary-700 hover:text-primary-50`}
          >
            <Search className="w-4 h-4" />
          </Button>
        </div>

        {/* Price Range */}
        <div className="flex gap-1">
          {/* Mínimo Price Selector */}
          <Select
            value={filters.priceRange[0]?.toString() || "any"}
            onValueChange={(value) =>
              handleFilterChange("priceRange", value, true)
            }
          >
            <SelectTrigger className="w-22 rounded-xl border-primary-400">
              <SelectValue>
                {formatPriceValue(filters.priceRange[0], true)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value="any">Preço mínimo</SelectItem>
              {(filters.offer === "sale" ? [500000, 1000000, 2500000, 5000000, 10000000] : [5000, 10000, 15000, 25000, 50000, 75000, 100000]).map((price) => (
                <SelectItem key={price} value={price.toString()}>
                  {price / 1000} mil MT+
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Máximo Price Selector */}
          <Select
            value={filters.priceRange[1]?.toString() || "any"}
            onValueChange={(value) =>
              handleFilterChange("priceRange", value, false)
            }
          >
            <SelectTrigger className="w-22 rounded-xl border-primary-400">
              <SelectValue>
                {formatPriceValue(filters.priceRange[1], false)}
              </SelectValue>
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value="any">Preço máximo</SelectItem>
              {(filters.offer === "sale" ? [500000, 1000000, 2500000, 5000000, 10000000] : [10000, 15000, 25000, 50000, 75000, 100000]).map((price) => (
                <SelectItem key={price} value={price.toString()}>
                  Até {price / 1000} mil MT
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Beds and Baths */}
        <div className="flex gap-1">
          {/* Beds */}
          <Select
            value={filters.beds}
            onValueChange={(value) => handleFilterChange("beds", value, null)}
          >
            <SelectTrigger className="w-26 rounded-xl border-primary-400">
              <SelectValue placeholder="Quartos" />
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value="any">Quartos</SelectItem>
              <SelectItem value="1">1+ quarto</SelectItem>
              <SelectItem value="2">2+ quartos</SelectItem>
              <SelectItem value="3">3+ quartos</SelectItem>
              <SelectItem value="4">4+ quartos</SelectItem>
            </SelectContent>
          </Select>

          {/* Baths */}
          <Select
            value={filters.baths}
            onValueChange={(value) => handleFilterChange("baths", value, null)}
          >
            <SelectTrigger className="w-26 rounded-xl border-primary-400">
              <SelectValue placeholder="Casas de banho" />
            </SelectTrigger>
            <SelectContent className="bg-white">
              <SelectItem value="any">Casas de banho</SelectItem>
              <SelectItem value="1">1+ casa de banho</SelectItem>
              <SelectItem value="2">2+ casas de banho</SelectItem>
              <SelectItem value="3">3+ casas de banho</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Property Type */}
        <Select
          value={filters.propertyType || "any"}
          onValueChange={(value) =>
            handleFilterChange("propertyType", value, null)
          }
        >
          <SelectTrigger className="w-32 rounded-xl border-primary-400">
            <SelectValue placeholder="Tipo de imóvel" />
          </SelectTrigger>
          <SelectContent className="bg-white">
            <SelectItem value="any">Tipo de imóvel</SelectItem>
            {Object.entries(PropertyTypeIcons).map(([type, Icon]) => (
              <SelectItem key={type} value={type}>
                <div className="flex items-center">
                  <Icon className="w-4 h-4 mr-2" />
                  <span>{formatEnumString(type)}</span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* View Mode */}
      <div className="flex flex-wrap items-center gap-4 p-2">
        <div className="flex border rounded-xl">
          <Button
            variant="ghost"
            className={cn(
              "px-3 py-1 rounded-none rounded-l-xl hover:bg-primary-600 hover:text-primary-50",
              viewMode === "list" ? "bg-primary-700 text-primary-50" : ""
            )}
            aria-label="Apresentar em lista"
            onClick={() => dispatch(setViewMode("list"))}
          >
            <List className="w-5 h-5" />
          </Button>
          <Button
            variant="ghost"
            className={cn(
              "px-3 py-1 rounded-none rounded-r-xl hover:bg-primary-600 hover:text-primary-50",
              viewMode === "grid" ? "bg-primary-700 text-primary-50" : ""
            )}
            aria-label="Apresentar em grelha"
            onClick={() => dispatch(setViewMode("grid"))}
          >
            <Grid className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default FiltersBar;
