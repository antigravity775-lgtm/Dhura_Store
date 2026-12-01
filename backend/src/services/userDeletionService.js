const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const prisma = require('../prismaClient');
const {
  BadRequestError,
  UnauthorizedError,
  AppError,
} = require('../middleware/errorMiddleware');

const DELETED_PLACEHOLDER_NAME = 'حساب محذوف';

async function deleteEphemeralUserData(tx, userId) {
  await tx.notificationDelivery.deleteMany({
    where: { deviceToken: { userId } },
  });
  await tx.notification.deleteMany({ where: { userId } });
  await tx.notificationPreference.deleteMany({ where: { userId } });
  await tx.deviceToken.deleteMany({ where: { userId } });
  await tx.review.deleteMany({ where: { userId } });
  await tx.favorite.deleteMany({ where: { userId } });
  await tx.cartItem.deleteMany({ where: { userId } });
  await tx.refreshToken.deleteMany({ where: { userId } });
}

/**
 * @param {string} targetUserId
 * @param {{ actorUserId?: string, password?: string, viaAdmin?: boolean }} options
 * @returns {Promise<{ mode: 'anonymized' | 'deleted' }>}
 */
async function deleteUserAccount(targetUserId, options = {}) {
  const { actorUserId, password, viaAdmin = false } = options;

  const user = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!user || user.deletedAt) {
    throw new AppError('المستخدم غير موجود', 404);
  }

  if (viaAdmin) {
    if (actorUserId && actorUserId === targetUserId) {
      throw new BadRequestError('لا يمكنك حذف حسابك من لوحة المسؤول. استخدم إعدادات الحساب لحذف حسابك.');
    }
  } else {
    if (!password) {
      throw new BadRequestError('كلمة المرور مطلوبة لتأكيد حذف الحساب');
    }
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError('كلمة المرور غير صحيحة');
    }
  }

  if (user.role === 'Admin') {
    const otherAdmins = await prisma.user.count({
      where: {
        role: 'Admin',
        deletedAt: null,
        isBlocked: false,
        id: { not: targetUserId },
      },
    });
    if (otherAdmins === 0) {
      throw new BadRequestError('لا يمكن حذف آخر مسؤول نشط في النظام');
    }
  }

  const orderCount = await prisma.order.count({ where: { buyerId: targetUserId } });

  const result = await prisma.$transaction(async (tx) => {
    await tx.auditLog.updateMany({
      where: { userId: targetUserId },
      data: { userId: null },
    });

    if (orderCount > 0) {
      await deleteEphemeralUserData(tx, targetUserId);
      const unusableHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
      await tx.user.update({
        where: { id: targetUserId },
        data: {
          fullName: DELETED_PLACEHOLDER_NAME,
          phoneNumber: null,
          email: `deleted+${targetUserId}@deleted.teeb.local`,
          passwordHash: unusableHash,
          city: null,
          address: null,
          locationUrl: null,
          isBlocked: true,
          isVerified: false,
          deletedAt: new Date(),
        },
      });
      return { mode: 'anonymized' };
    }

    await tx.user.delete({ where: { id: targetUserId } });
    return { mode: 'deleted' };
  });

  return result;
}

module.exports = { deleteUserAccount };
