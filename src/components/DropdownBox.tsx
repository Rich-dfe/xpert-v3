import { DropdownProps } from "@/types";
import { forwardRef } from "react";

export const DropdownBox = forwardRef<HTMLSelectElement,DropdownProps>(
({label,options,placeholder,error,...props},ref) =>{
    return(
        <label className="flex flex-col gap-1 w-full md:w-40">
            <span className="text-xs text-muted-foreground">{label}</span>

            <select
                ref={ref}
                {...props}
                className="h-8 w-full truncate rounded-lg border border-input bg-card px-2 text-sm text-card-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                    {/* <option value="" disabled>{placeholder ?? "Select an option"}</option> */}
                    <option value="">Select an option</option>
                    {options.map((opt) => (
                        <option key = {opt.value} value = {opt.value}>
                        {opt.label}
                    </option>
                    ))}
            </select>

            {error && <span className="text-destructive">{error}</span>}
        </label>
        )
    }
)
