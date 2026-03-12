import React, { useState, useRef, useEffect, useMemo } from "react";
import { ChevronDown } from "lucide-react";

/**
 * @param {object | string | number | null} value - Aktualna wartość.
 * @param {function(object | null): void} onChange - Zawsze zwraca CAŁY obiekt opcji lub null.
 * @param {Array<object>} options - Tablica obiektów opcji.
 */
const BetterSelect = ({
  value,
  onChange,
  options = [],
  placeholder = "Wybierz...",
  clearable = true,
  clearLabel = "Brak",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const selectRef = useRef(null);

  const selectedOption = useMemo(() => {
    if (!value) return null;
    if (typeof value === "object") {
      return options.find((opt) => opt.id === value.id) || null;
    }
    return options.find((opt) => opt.id === value) || null;
  }, [value, options]);

  const handleToggle = () => setIsOpen(!isOpen);

  const handleOptionClick = (option) => {
    setIsOpen(false);
    if (onChange) {
      onChange(option);
    }
  };

  const handleClearSelection = () => {
    setIsOpen(false);
    if (onChange) {
      onChange(null);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (event) => {
      if (selectRef.current && !selectRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const displayValue = selectedOption ? (
    <div className="flex items-center gap-2">
      {selectedOption.img && (
        <img
          src={selectedOption.img}
          alt={selectedOption.name}
          className="w-5 h-5 object-contain rounded-sm"
        />
      )}
      <span className="truncate">{selectedOption.name}</span>
    </div>
  ) : (
    <span className="text-gray-500 truncate">{placeholder}</span>
  );

  return (
    <div ref={selectRef} className="relative w-full">
      <div
        className={`flex items-center justify-between w-full px-3 py-2 h-10 bg-white border rounded-md text-sm cursor-pointer transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 ${
          isOpen ? "border-blue-500 ring-1 ring-blue-500" : "border-gray-300"
        }`}
        onClick={handleToggle}
      >
        <div className="flex-1 overflow-hidden">{displayValue}</div>

        <ChevronDown
          className={`w-4 h-4 text-gray-400 transition-transform duration-200 shrink-0 ml-2 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </div>

      {isOpen && (
        <ul
          className="absolute z-50 w-full mt-1 py-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto custom-scrollbar"
          onClick={(e) => e.stopPropagation()}
        >
          {clearable && (
            <li
              className="px-3 py-2 text-sm text-gray-500 italic hover:bg-gray-100 cursor-pointer transition-colors"
              onClick={handleClearSelection}
            >
              <span>{clearLabel}</span>
            </li>
          )}

          {options.map((option) => (
            <li
              key={option.id}
              className={`px-3 py-2 text-sm flex items-center gap-2 cursor-pointer transition-colors ${
                selectedOption && selectedOption.id === option.id
                  ? "bg-blue-50 text-blue-700 font-medium"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
              onClick={() => handleOptionClick(option)}
            >
              {option.img && (
                <img
                  src={option.img}
                  alt={option.name}
                  className="w-5 h-5 object-contain rounded-sm shrink-0"
                />
              )}
              <span className="truncate">{option.name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default BetterSelect;
