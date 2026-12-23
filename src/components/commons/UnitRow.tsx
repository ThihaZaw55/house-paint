import type { Unit } from "@/types/unit";
import { SquarePen, Trash } from "lucide-react";
import React from "react";

    interface UnitRowProps{
        unitId: number;
        unit: Unit;
        editId: number | null;
        onEdit: (unit: Unit) => void;
        onDelete: (id:number) => void;
    }
    
const UnitRow = React.memo(({unit, editId, onEdit, onDelete }: UnitRowProps) => {

    return (
        <tr 
                    className={editId === unit.unitId ? "bg-blue-50/50 transition-colors" : "transition-colors hover:bg-slate-50"}
                  >
                    <td className="py-2 px-4 font-mono text-xs font-semibold text-slate-500 w-24">#{unit.unitId}</td>
                    <td className="py-2 px-4 font-medium text-slate-800">
                      <div className="flex items-center gap-2">
                        <span>{unit.unitName}</span>
                        { editId === unit.unitId && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-100 text-blue-800">
                            Editing
                          </span>
                        ) }
                      </div>
                    </td>
                    <td className="py-2 px-4 text-right w-40">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEdit(unit)}
                          className="px-2 py-1.5 text-xs font-medium text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors border border-transparent hover:border-blue-200"
                        >
                          <SquarePen className="w-4 h-4 mr-1" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(unit.unitId!)}
                          className="px-2 py-1.5 text-xs font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors border border-transparent hover:border-red-200"
                        >
                          <Trash className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
        </tr>
    );
})

export default UnitRow;