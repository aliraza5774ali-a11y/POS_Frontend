import React from "react";
import { inputBase } from "./tokens";

const TextInput = React.forwardRef(({ className = "", type = "text", ...props }, ref) => {
  return (
    <input
      ref={ref}
      type={type}
      className={`${inputBase} ${className}`}
      {...props}
    />
  );
});

TextInput.displayName = "TextInput";
export default TextInput;
