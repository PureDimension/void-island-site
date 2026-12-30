'use client';

import { createContext, useContext, useState } from 'react';

const FilterContext = createContext<{ filterOn: boolean; setFilterOn: React.Dispatch<React.SetStateAction<boolean>> } | undefined>(undefined);

export function FilterProvider({ children }: { children: React.ReactNode }) {
  const [filterOn, setFilterOn] = useState(false);
  return (
    <FilterContext.Provider value={{ filterOn, setFilterOn }}>
      {children}
    </FilterContext.Provider>
  );
}

export function useFilter() {
  return useContext(FilterContext)!;
}

export default FilterContext;
