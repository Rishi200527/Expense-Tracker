const ExcelJS = require('exceljs');
const Expense = require('../models/Expense');

exports.exportExcel = async (req, res) => {
    try {
        const expenses = await Expense.find({ user: req.user.id }).sort({ date: -1 });

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Expenses Report');

        worksheet.columns = [
            { header: 'Date', key: 'date', width: 15 },
            { header: 'Description', key: 'description', width: 30 },
            { header: 'Category', key: 'category', width: 15 },
            { header: 'Type', key: 'transactionType', width: 10 },
            { header: 'Mode', key: 'type', width: 10 },
            { header: 'Amount', key: 'amount', width: 15 }
        ];

        expenses.forEach(exp => {
            worksheet.addRow({
                date: new Date(exp.date).toLocaleDateString(),
                description: exp.description,
                category: exp.category,
                transactionType: exp.transactionType,
                type: exp.type,
                amount: exp.amount
            });
        });

        // Style the header
        worksheet.getRow(1).font = { bold: true };
        worksheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFE0E0E0' }
        };

        res.setHeader(
            'Content-Disposition',
            'attachment; filename=expenses_report.xlsx'
        );
        res.setHeader(
            'Content-Type',
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        );

        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        console.error('Export Error:', error);
        res.status(500).json({ message: 'Error exporting expenses' });
    }
};
