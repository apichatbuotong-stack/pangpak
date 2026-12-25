# แผงผัก v1 · รุ่นเชื่อมต่อ Supabase

ต้นฉบับคือ [เวอร์ชันที่เลือก](https://pangpak-4qiqcg5va-my-home-biz.vercel.app/) จาก [33094c45](https://github.com/apichatbuotong-stack/pangpak/commit/33094c45a8ea6f2204ddfe0c1c5ad49ae678dc8f) สาขา feature/guest-order-stock-checklist ชื่อเดิมในหน้าเว็บคือ v4.7 ใช้ชื่อ v1 เพื่ออ้างถึงเวอร์ชันนี้ร่วมกัน

ทำงานต่อจากสาขา refactor/v1 และระบุ commit เมื่อต้องส่งงานข้ามแชต ดู [คู่มือโครงการ](docs/PROJECT.md)

เปิดด้วย python -m http.server 8000 แล้วเข้า http://localhost:8000 คำสั่งซื้อและการแก้สต๊อกมีผลกับร้านจริง ข้อมูลในเครื่องแยกตามโดเมน

## การทดสอบ

- node tests/preview.mjs ตรวจขอบเขตคำขอของรุ่นเชื่อมต่อ Supabaseด้วยข้อมูลจำลอง
- python tests/screens.py เปิด 14 หน้าด้วย Python Playwright และ Chromium ที่ /usr/bin/chromium ปิดเครือข่ายภายนอกและจำลองการเข้าสู่ระบบ สั่งซื้อ และปรับสต๊อก เพิ่มพาธของ index.html ต้นฉบับเป็นอาร์กิวเมนต์เพื่อเปรียบเทียบข้อความแต่ละหน้า
