import React from "react";
import { inputBase } from "./tokens";

const DatePicker = React.forwardRef(({ className = "", ...props }, ref) => {
  return (
    <input
      ref={ref}
      type="date"
      className={`${inputBase} [color-scheme:light] dark:[color-scheme:dark] ${className}`}
      {...props}
    />
  );
});

DatePicker.displayName = "DatePicker";
export default DatePicker;
