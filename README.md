# subsakana-website

เนื้อหาของเว็บ [ซับซากานะ](https://subsakana.netlify.app) ช่องให้ความรู้เกี่ยวกับปลา

- `data.js` ข้อมูลตอนและชื่อปลา 3 ภาษา วิธีเพิ่มตอนอยู่ต้นไฟล์
- `img/` ภาพปก 720x960
- `fonts/` M PLUS Rounded 1c (SIL Open Font License) เฉพาะชุดตัวอักษรที่เว็บยังไม่มี
- `reef/` หน้าอควาเรียมขนฟู 3 มิติ 3 ภาษา เปิดที่ https://suphanutn.github.io/subsakana-website/reef/
- `reef/fish.js` รูปร่างและลายของปลาจากคลิป บรรทัดละชนิด ชื่อ ข้อมูล และลิงก์คลิปดึงจาก `data.js`
- `reef/fish.webp` รูปย่อในสมุดปลา เรียงตามลำดับใน `fish.js`
- `reef/lang.js` ข้อความไทย อังกฤษ ญี่ปุ่นของหน้าเล่น
- `reef/vote.json` ตัวเลือกโหวตปลาตอนต่อไป ปุ่มโหวตขึ้นเมื่อช่อง `api` มีที่อยู่
- `reef/stats.js` สถิติ Google Analytics ของหน้าเล่น โหลดเฉพาะคนที่กดยินยอม
- `reef.js` การ์ดและเมนูบนหน้าแรกที่พาไป `reef/` เรียกจากต้นไฟล์ `data.js` ภาพของการ์ดคือ `img/reef.jpg`

เว็บอ่านไฟล์เหล่านี้ผ่าน GitHub Pages แก้แล้วขึ้นเว็บเองภายในราว 10 นาที
- `tools/` สคริปต์ทำรูปย่อปลา (`fish_webp.py`) และตรวจปลาใหม่ (`check_fish.py`)
