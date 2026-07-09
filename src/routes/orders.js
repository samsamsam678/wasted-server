const router = require('express').Router()
const prisma = require('../lib/prisma')
const { authMiddleware, requireRole } = require('../middleware/auth')

// 주문 생성 (유저만)
router.post('/', authMiddleware, requireRole('USER'), async (req, res) => {
  const { productId, quantity } = req.body

  if (!productId || !quantity || quantity < 1) {
    return res.status(400).json({ message: '올바른 주문 정보를 입력해주세요' })
  }

  const product = await prisma.product.findUnique({ where: { id: productId } })
  if (!product) return res.status(404).json({ message: '상품을 찾을 수 없습니다' })
  if (product.stock < quantity) return res.status(400).json({ message: '재고가 부족합니다' })

  const [order] = await prisma.$transaction([
    prisma.order.create({
      data: { userId: req.user.id, productId, quantity }
    }),
    prisma.product.update({
      where: { id: productId },
      data: { stock: { decrement: quantity } }
    })
  ])
  res.json(order)
})

// 내 주문 목록 (유저)
router.get('/my', authMiddleware, requireRole('USER'), async (req, res) => {
  const orders = await prisma.order.findMany({
    where: { userId: req.user.id },
    include: { product: { include: { store: true } }, review: true },
    orderBy: { createdAt: 'desc' }
  })
  res.json(orders)
})

// 가게 주문 목록 (가게)
router.get('/store', authMiddleware, requireRole('STORE'), async (req, res) => {
  const store = await prisma.store.findUnique({ where: { userId: req.user.id } })
  if (!store) return res.status(404).json({ message: '가게 정보가 없습니다' })

  const orders = await prisma.order.findMany({
    where: { product: { storeId: store.id } },
    include: { product: true, user: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'desc' }
  })
  res.json(orders)
})

// 주문 상태 변경 (자기 가게 주문만)
router.patch('/:id/status', authMiddleware, requireRole('STORE'), async (req, res) => {
  const { status } = req.body
  const validStatuses = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED']

  if (!validStatuses.includes(status)) {
    return res.status(400).json({ message: '올바르지 않은 주문 상태입니다' })
  }

  const store = await prisma.store.findUnique({ where: { userId: req.user.id } })
  if (!store) return res.status(404).json({ message: '가게 정보가 없습니다' })

  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: { product: true }
  })
  if (!order) return res.status(404).json({ message: '주문을 찾을 수 없습니다' })
  if (order.product.storeId !== store.id) return res.status(403).json({ message: '권한이 없습니다' })

  const updated = await prisma.order.update({
    where: { id: req.params.id },
    data: { status }
  })
  res.json(updated)
})

module.exports = router
