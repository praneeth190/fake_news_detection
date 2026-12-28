import React from "react";

const shapes = {
  History: "M3 5v6h6 M3 11a9 9 0 1 1 2 7 M12 7v5l3 2",
  Close: "M6 6l12 12M6 18L18 6",
  ContentPaste: "M8 5H5v16h14V5h-3M9 3h6v4H9zM9 12h6M9 16h4",
  NorthEast: "M5 19L19 5M6 5h13v13",
  AutoAwesome: "M10 4Q10 13 2 13Q10 13 10 22Q10 13 18 13Q10 13 10 4ZM19 2v6M16 5h6",
  Moon: "M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z",
  Sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"
};

function icon(name) {
  return function SymbolIcon() {
    return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={shapes[name]} />
    </svg>;
  };
}

export const { History, Close, ContentPaste, NorthEast, AutoAwesome, Moon, Sun } =
  Object.fromEntries(Object.keys(shapes).map(name => [name, icon(name)]));