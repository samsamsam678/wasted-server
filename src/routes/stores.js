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

// 전체 가게 목록
router.get('/', async (req, res) => {
  const stores = await prisma.store.findMany({
    include: { products: { where: { stock: { gt: 0 } } } }
  })
  res.json(stores)
})

module.exports = router
