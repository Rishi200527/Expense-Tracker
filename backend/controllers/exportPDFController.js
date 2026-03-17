const { jsPDF } = require("jspdf");
require("jspdf-autotable");
const Expense = require('../models/Expense');

exports.exportPDF = async (req, res) => {
    try {
        const expenses = await Expense.find({ user: req.user.id }).sort({ date: -1 });

        const doc = new jsPDF();

        doc.text("Expense Tracker - Financial Report", 14, 15);
        doc.setFontSize(10);
        doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 22);

        const tableData = expenses.map(exp => [
            new Date(exp.date).toLocaleDateString(),
            exp.description,
            exp.category,
            exp.transactionType.toUpperCase(),
            exp.amount.toFixed(2)
        ]);

        doc.autoTable({
            startY: 30,
            head: [['Date', 'Description', 'Category', 'Type', 'Amount']],
            body: tableData,
            theme: 'grid',
            headStyles: { fillColor: [59, 130, 246] } // Blue color
        });

        const pdfBuffer = doc.output('arraybuffer');

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename=expenses_report.pdf');
        res.send(Buffer.from(pdfBuffer));
    } catch (error) {
        console.error('PDF Export Error:', error);
        res.status(500).json({ message: 'Error exporting PDF' });
    }
};
