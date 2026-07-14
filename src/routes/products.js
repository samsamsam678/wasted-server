const router = require('express').Router()
const prisma = require('../lib/prisma')
const { authMiddleware, requireRole } = require('../middleware/auth')

// 전체 상품 조회 (유저용)
router.get('/', async (req, res) => {
  const products = await prisma.product.findMany({
    where: { stock: { gt: 0 }, expiresAt: { gt: new Date() } },
    include: { store: true },
    orderBy: { expiresAt: 'asc' }
  })
  res.json(products)
})

// 상품 상세 조회 (유저용)
router.get('/:id', async (req, res) => {
  const product = await prisma.product.findUnique({
    where: { id: req.params.id },
    include: { store: true },
  })
  if (!product) return res.status(404).json({ message: '상품을 찾을 수 없습니다' })
  res.json(product)
})

// 상품 등록 (가게만)
router.post('/', authMiddleware, requireRole('STORE'), async (req, res) => {
  const { name, description, originalPrice, discountPrice, stock, expiresAt, imageUrl } = req.body

  if (!name || !originalPrice || !discountPrice || !stock || !expiresAt) {
    return res.status(400).json({ message: '필수 항목을 입력해주세요' })
  }

  const store = await prisma.store.findUnique({ where: { userId: req.user.id } })
  if (!store) return res.status(404).json({ message: '가게 정보가 없습니다' })

  const product = await prisma.product.create({
    data: { name, description, originalPrice, discountPrice, stock, expiresAt: new Date(expiresAt), imageUrl, storeId: store.id }
  })
  res.json(product)
})

// 상품 수정 (자기 가게 상품만)
router.put('/:id', authMiddleware, requireRole('STORE'), async (req, res) => {
  const store = await prisma.store.findUnique({ where: { userId: req.user.id } })
  if (!store) return res.status(404).json({ message: '가게 정보가 없습니다' })

  const product = await prisma.product.findUnique({ where: { id: req.params.id } })
  if (!product) return res.status(404).json({ message: '상품을 찾을 수 없습니다' })
  if (product.storeId !== store.id) return res.status(403).json({ message: '권한이 없습니다' })

  const updated = await prisma.product.update({
    where: { id: req.params.id },
    data: req.body
  })
  res.json(updated)
})

// 상품 삭제 (자기 가게 상품만)
router.delete('/:id', authMiddleware, requireRole('STORE'), async (req, res) => {

  const store = await prisma.store.findUnique({ where: { userId: req.user.id } })

  if (!store) return res.status(404).json({ message: '가게 정보가 없습니다' })

  const product = await prisma.product.findUnique({ where: { id: req.params.id } })

  if (!product) return res.status(404).json({ message: '상품을 찾을 수 없습니다' })
  if (product.storeId !== store.id) return res.status(403).json({ message: '권한이 없습니다' })

  await prisma.product.delete({ where: { id: req.params.id } })
  res.json({ message: '삭제 완료' })
})

module.exports = router
