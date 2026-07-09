const router = require('express').Router()
const prisma = require('../lib/prisma')
const { authMiddleware, requireRole } = require('../middleware/auth')

// 내 찜 목록
router.get('/', authMiddleware, requireRole('USER'), async (req, res) => {
  const favorites = await prisma.favorite.findMany({
    where: { userId: req.user.id },
    include: { store: { include: { products: { where: { stock: { gt: 0 } } } } } },
    orderBy: { createdAt: 'desc' }
  })
  res.json(favorites)
})

// 찜 추가/취소 토글
router.post('/:storeId', authMiddleware, requireRole('USER'), async (req, res) => {
  const { storeId } = req.params

  const existing = await prisma.favorite.findUnique({
    where: { userId_storeId: { userId: req.user.id, storeId } }
  })

  if (existing) {
    await prisma.favorite.delete({ where: { id: existing.id } })
    return res.json({ liked: false })
  }

  await prisma.favorite.create({
    data: { userId: req.user.id, storeId }
  })
  res.json({ liked: true })
})

module.exports = router
