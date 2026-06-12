const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const pool = require('../config/db');
const { error } = require('../utils/response');

async function getAuctionReportRows() {
  const [rows] = await pool.execute(`
    SELECT 
      a.id AS auction_id,
      i.name AS item_name,
      i.initial_price,
      a.status
    FROM auctions a
    JOIN items i ON a.item_id = i.id
  `);
  return rows;
}

exports.exportAuctionPDF = async (req, res) => {
  try {
    const rows = await getAuctionReportRows();

    const doc = new PDFDocument({ margin: 50 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename=veloura-auction-report.pdf'
    );

    doc.pipe(res);

    doc
      .fillColor('#6C4E31')
      .fontSize(22)
      .text('Veloura Auction Report', { align: 'center' });

    doc.moveDown(2);

    doc
      .fillColor('#ffffff')
      .rect(50, doc.y, 500, 25)
      .fill('#6C4E31');

    doc
      .fillColor('#ffffff')
      .fontSize(12)
      .text('No', 60, doc.y + 7)
      .text('Item Name', 100, doc.y + 7)
      .text('Price', 280, doc.y + 7)
      .text('Status', 400, doc.y + 7);

    doc.moveDown();

    rows.forEach((data, index) => {
      const y = doc.y + 10;

      if (index % 2 === 0) {
        doc
          .rect(50, y - 5, 500, 20)
          .fill('#f5f5f5');
      }

      doc
        .fillColor('#000000')
        .fontSize(11)
        .text(index + 1, 60, y)
        .text(data.item_name, 100, y)
        .text(`Rp ${data.initial_price}`, 280, y)
        .fillColor(
          data.status === 'active'
            ? '#2ecc71'
            : data.status === 'ended'
            ? '#e74c3c'
            : '#f39c12'
        )
        .text(data.status, 400, y);

      doc.moveDown();
    });

    doc.end();
  } catch (e) {
    return error(res, 'Export PDF failed', 'SERVER_ERROR', 500, e.message);
  }
};

exports.exportAuctionExcel = async (req, res) => {
  try {
    const rows = await getAuctionReportRows();

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Veloura Auction Report');

    worksheet.columns = [
      { header: 'No', key: 'no', width: 6 },
      { header: 'Item Name', key: 'item_name', width: 35 },
      { header: 'Price', key: 'initial_price', width: 14 },
      { header: 'Status', key: 'status', width: 12 }
    ];

    worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
    worksheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF6C4E31' }
    };

    rows.forEach((r, idx) => {
      worksheet.addRow({
        no: idx + 1,
        item_name: r.item_name,
        initial_price: r.initial_price,
        status: r.status
      });
    });

    const fileName = 'veloura-auction-report.xlsx';
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename=${fileName}`);

    await workbook.xlsx.write(res);
    res.end();
  } catch (e) {
    return error(res, 'Export Excel failed', 'SERVER_ERROR', 500, e.message);
  }
};

