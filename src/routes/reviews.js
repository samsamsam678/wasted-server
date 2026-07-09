const router = require('express').Router()
const prisma = require('../lib/prisma')
const { authMiddleware, requireRole } = require('../middleware/auth')

// 리뷰 작성
router.post('/', authMiddleware, requireRole('USER'), async (req, res) => {
  try {
    const { orderId, rating, content } = req.body
    if (!orderId || !rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: '올바른 리뷰 정보를 입력해주세요' })
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { product: true, review: true },
    })
    if (!order) return res.status(404).json({ message: '주문을 찾을 수 없어요' })
    if (order.userId !== req.user.id) return res.status(403).json({ message: '권한이 없어요' })
    if (order.review) return res.status(409).json({ message: '이미 리뷰를 작성했어요' })

    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
    if (order.createdAt < threeDaysAgo) {
      return res.status(400).json({ message: '리뷰 작성 기간(3일)이 지났어요' })
    }

    const review = await prisma.review.create({
      data: {
        orderId,
        rating,
        content,
        userId: req.user.id,
        storeId: order.product.storeId,
      },
    })
    res.json(review)
  } catch (e) {
    console.error(e)
    res.status(500).json({ message: '리뷰 저장에 실패했어요' })
  }
})

module.exports = router
