export function parse(qifData: string) {
    const transactions = [];
    const lines = qifData.split('\n');
    let currentTransaction: any = {};

    for (let line of lines) {
        line = line.trim();
        if (!line) continue;

        const code = line[0];
        const data = line.substring(1);

        switch (code) {
            case 'D': // Date
                currentTransaction.date = data;
                // Simple date parsing, might need adjustment based on format (often MM/DD/YYYY or DD/MM/YYYY)
                // For now relying on JS Date constructor which handles standard US format well
                break;
            case 'T': // Amount
                currentTransaction.amount = parseFloat(data.replace(',', ''));
                break;
            case 'P': // Payee
                currentTransaction.payee = data;
                break;
            case 'M': // Memo
                currentTransaction.memo = data;
                break;
            case '^': // End of record
                if (currentTransaction.date && currentTransaction.amount) {
                    transactions.push(currentTransaction);
                }
                currentTransaction = {};
                break;
            default:
                break;
        }
    }
    return transactions;
}
