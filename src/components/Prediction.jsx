import React, { useEffect, useState, useMemo } from "react";
import "../assets/css/Prediction.css";

export default function Prediction({ provinceFilter = null, districtFilter = null, selectedDate, selectedDayIndex = 0 }) {
  const [floodData, setFloodData] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(15);
  const [pageInput, setPageInput] = useState(1);

  // 1. Fetch Data
  useEffect(() => {
    setLoading(true);
    // fetch("https://back-northern-flood-tracker.onrender.com/FloodData")
    fetch("http://127.0.0.1:8000/FloodData")
      .then((res) => res.json())
      .then((data) => {
        setFloodData(data.data || []);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Error fetching data:", err);
        setFloodData([]);
        setLoading(false);
      });
  }, []);

  // 2. Filter Logic
  const filteredData = useMemo(() => {
    if (loading || floodData.length === 0) return [];

    let targetDateStr = "";

    if (selectedDate) {
      const d = new Date(selectedDate);
      // คำนวณย้อนหลังหา Base Date
      d.setDate(d.getDate() - (selectedDayIndex + 1));

      // Force Year 2024
      const year = "2024";
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      targetDateStr = `${year}-${month}-${day}`;
    }

    return floodData.filter((item) => {
      const provinceMatch = provinceFilter ? item.province === provinceFilter : true;
      const districtMatch = districtFilter ? item.district === districtFilter : true;
      const dateMatch = targetDateStr ? item.date === targetDateStr : true;

      return provinceMatch && districtMatch && dateMatch;
    });
  }, [floodData, provinceFilter, districtFilter, selectedDate, selectedDayIndex, loading]);

  // 3. Pagination Logic
  const totalItems = filteredData.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const startIdx = (currentPage - 1) * itemsPerPage;
  const paginatedData = filteredData.slice(startIdx, startIdx + itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
    setPageInput(1);
  }, [provinceFilter, districtFilter, itemsPerPage, selectedDate, selectedDayIndex]);

  const changePage = (direction) => {
    let newPage = currentPage + direction;
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      setPageInput(newPage);
    }
  };

  const handlePageInput = (e) => {
    const val = Number(e.target.value);
    setPageInput(e.target.value);
    if (val >= 1 && val <= totalPages) setCurrentPage(val);
  };

  // 🔴 4. Status Logic (แก้ไขใหม่ให้ตรงกับแผนที่)
  const getStatusInfo = (item) => {
    // แปลงค่าเป็นตัวเลขให้ชัวร์
    const p1 = Number(item["Flood_T+1_Pred"]);
    const p2 = Number(item["Flood_T+2_Pred"]);
    const p3 = Number(item["Flood_T+3_Pred"]);

    // Logic: 
    // สีแดง (Flood) = เกิดน้ำท่วมในวันที่เลือก
    // สีเหลือง (Warning) = วันที่เลือกยังไม่ท่วม แต่วันหน้าจะท่วม (แจ้งเตือนล่วงหน้า)

    if (selectedDayIndex === 0) { // กรณีเลือก: วันนี้ (T+1)
        if (p1 === 1 || p1 === 2) return { label: "เกิดน้ำท่วม", className: "status-flood" }; // แดง
        if (p2 >= 1 || p3 >= 1) return { label: "เฝ้าระวัง", className: "status-warning" }; // เหลือง (เตือนล่วงหน้า)
    } 
    else if (selectedDayIndex === 1) { // กรณีเลือก: พรุ่งนี้ (T+2)
        if (p2 === 1 || p2 === 2) return { label: "เกิดน้ำท่วม", className: "status-flood" }; // แดง
        if (p3 >= 1) return { label: "เฝ้าระวัง", className: "status-warning" }; // เหลือง
    } 
    else { // กรณีเลือก: วันที่สาม (T+3)
        if (p3 === 1 || p3 === 2) return { label: "เกิดน้ำท่วม", className: "status-flood" }; // แดง
    }

    // ถ้าไม่เข้าเงื่อนไขบน คือ ปกติ (เขียว)
    return { label: "ปกติ", className: "status-normal" };
  };

  const formatDateThai = (dateInput) => {
    if (!dateInput) return "-";
    const d = new Date(dateInput);
    if (isNaN(d.getTime())) return "-";
    return d.toLocaleDateString("th-TH", { day: "numeric", month: "long", year: "numeric" });
  };

  return (
    <div className="prediction-wrapper">
      <div className="table-card">
        <div className="table-responsive">
          <table className="custom-table">
            <thead>
              <tr>
                <th style={{ width: "25%" }}>จังหวัด</th>
                <th style={{ width: "25%" }}>อำเภอ</th>
                <th style={{ width: "25%" }}>ตำบล</th>
                <th style={{ width: "25%", textAlign: "center" }}>สถานการณ์</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="4" className="no-data">กำลังโหลดข้อมูล...</td></tr>
              ) : paginatedData.length > 0 ? (
                paginatedData.map((item, idx) => {
                  const status = getStatusInfo(item);
                  return (
                    <tr key={idx}>
                      <td>{item.province}</td>
                      <td>{item.district}</td>
                      <td>{item.subdistrict}</td>
                      <td align="center">
                        <span className={`badge ${status.className}`}>
                          {status.label}
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="4" className="no-data">
                    ไม่พบข้อมูลสำหรับวันที่ {formatDateThai(selectedDate)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* Footer */}
        <div className="table-footer">
          <div className="footer-left">
            <span>จำนวนแถวต่อหน้า</span>
            <select className="items-select" value={itemsPerPage} onChange={(e) => setItemsPerPage(Number(e.target.value))}>
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
          <div className="footer-right">
            <span className="showing-text">แสดง {totalItems === 0 ? 0 : startIdx + 1}-{Math.min(startIdx + itemsPerPage, totalItems)} จาก {totalItems}</span>
            <div className="pagination-controls">
              <button className="page-btn" onClick={() => changePage(-1)} disabled={currentPage === 1}>←</button>
              <input type="number" className="page-input" value={pageInput} onChange={handlePageInput} />
              <button className="page-btn" onClick={() => changePage(1)} disabled={currentPage === totalPages}>→</button>
            </div>
          </div>
        </div>
      </div>
      
      <div className="update-label">
        ข้อมูลพยากรณ์ประจำวันที่ {formatDateThai(selectedDate || new Date())}
      </div>
    </div>
  );
}