import { baixarArquivo } from "./api";

// Baixa a planilha (.xlsx) com tudo o que foi vendido e gasto
export const baixarPlanilhaBackup = () => baixarArquivo("/backup/planilha", "sgcc-backup.xlsx");
