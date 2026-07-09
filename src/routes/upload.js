const router = require('express').Router()
const path = require('path')
const fs = require('fs')
const { authMiddleware } = require('../middleware/auth')

const uploadDir = path.join(__dirname, '../../uploads')
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true })

router.post('/', authMiddleware, (req, res) => {
  try {
    const { image, mimeType } = req.body
    if (!image) return res.status(400).json({ message: '이미지가 없어요' })

    const ext = (mimeType ?? 'image/jpeg').includes('png') ? '.png' : '.jpg'
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`
    const filepath = path.join(uploadDir, filename)

    fs.writeFileSync(filepath, Buffer.from(image, 'base64'))
    res.json({ path: `/uploads/${filename}` })
  } catch (e) {
    console.error(e)
    res.status(500).json({ message: '업로드에 실패했어요' })
  }
})

module.exports = router
