const router = require('express').Router()
const prisma = require('../lib/prisma')
const { authMiddleware, requireRole } = require('../middleware/auth')

// 가게 등록
router.post('/', authMiddleware, requireRole('STORE'), async (req, res) => {
  const { name, address, lat, lng, phone, imageUrl } = req.body
  const store = await prisma.store.create({
    data: { name, address, lat, lng, phone, imageUrl, userId: req.user.id }
  })
  res.json(store)
})

// 내 가게 조회
router.get('/my', authMiddleware, requireRole('STORE'), async (req, res) => {
  const store = await prisma.store.findUnique({
    where: { userId: req.user.id },
    include: { products: true }
  })
  res.json(store)
})

// 내 가게 수정
router.patch('/my', authMiddleware, requireRole('STORE'), async (req, res) => {
  try {
    const { name, address, phone, lat, lng, imageUrl, isClosed } = req.body
    const data = {}
    if (name !== undefined) data.name = name
    if (address !== undefined) data.address = address
    if (phone !== undefined) data.phone = phone
    if (lat !== undefined) data.lat = lat
    if (lng !== undefined) data.lng = lng
    if (imageUrl !== undefined) data.imageUrl = imageUrl
    if (isClosed !== undefined) data.isClosed = isClosed
    const store = await prisma.store.upsert({
      where: { userId: req.user.id },
      update: data,
      create: { ...data, userId: req.user.id, name: data.name ?? '', address: data.address ?? '' },
    })
    res.json(store)
  } catch (e) {
    console.error(e)
    res.status(500).json({ message: '가게 정보 수정에 실패했어요' })
  }
})

// 전체 가게 목록
router.get('/', async (req, res) => {
  const stores = await prisma.store.findMany({
    include: { products: { where: { stock: { gt: 0 } } } }
  })
  res.json(stores)
})

module.exports = router
