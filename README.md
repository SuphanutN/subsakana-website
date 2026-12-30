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
- `reef/keeper/` เกมผู้พิทักษ์แนวขนฟู กำลังทดลองเล่น ยังไม่มีลิงก์จากหน้าเว็บ เปิดตรงที่ https://suphanutn.github.io/subsakana-website/reef/keeper/
  - `data.js` ปลา ศัตรู ผู้ช่วย ด่าน และข้อความ 3 ภาษา ปรับความยากได้ที่นี่
  - `sim.js` กติกา `main.js` ภาพ ปุ่ม และเซฟ `sound.js` เสียง `art/` ภาพที่ถ่ายจากตัวขนฟู 3 มิติ
  - `cloud.js` ล็อกอินและเซฟบนคลาวด์ ใช้ Firebase (`firebase.js` คือ SDK ที่รวมไฟล์ไว้แล้ว) เปิดใช้โดยใส่ค่าใน `config.js`
  - เปิดระบบล็อกอิน: สร้างโปรเจกต์ Firebase (แผน Spark ฟรี) > เพิ่มเว็บแอป > Authentication เปิด Email/Password และ Google > Authorized domains เพิ่ม `suphanutn.github.io` > สร้าง Firestore แล้ววางกฎจาก `firestore.rules` > ใส่ค่าใน `config.js`
- `reef/stats.js` สถิติ Google Analytics ของหน้าเล่น โหลดเฉพาะคนที่กดยินยอม
- `reef.js` การ์ดและเมนูบนหน้าแรกที่พาไป `reef/` เรียกจากต้นไฟล์ `data.js` ภาพของการ์ดคือ `img/reef.jpg`

เว็บอ่านไฟล์เหล่านี้ผ่าน GitHub Pages แก้แล้วขึ้นเว็บเองภายในราว 10 นาที
- `tools/` สคริปต์ทำรูปย่อปลา (`fish_webp.py`) และตรวจปลาใหม่ (`check_fish.py`)
