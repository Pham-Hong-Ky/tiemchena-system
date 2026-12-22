import { prisma } from "@/lib/prisma";
import { SHOP_ENV } from "@/config/shopEnv";

export function todayVN(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
}

export async function isClosedToday(): Promise<boolean> {
  const s = await prisma.storeSetting.findUnique({ where: { id: "default" }, select: { closedDate: true } });
  return !!s && s.closedDate === todayVN();
}

const THEMES = ["default", "tet", "noel", "halloween"];
const EDITABLE_FIELDS = [
  "storeName",
  "hotline",
  "address",
  "openingHours",
  "bannerAnnouncement",
  "zaloUrl",
  "isAcceptingOrders",
  "closedDate",
  "theme",
];

export const settingService = {
  async getSettings() {
    let setting = await prisma.storeSetting.findUnique({
      where: { id: "default" },
    });

    if (!setting) {
      setting = await prisma.storeSetting.create({
        data: {
          id: "default",
          storeName: "Tiệm Chè Na",
          hotline: SHOP_ENV.hotline || "Tiệm Chè Na",
          address: "Vũ Lăng, Ngũ Hiệp, Thanh Trì, Hà Nội",
          openingHours: "09:00 - 22:30",
          bannerAnnouncement: "GIẢM NGAY 10% tổng hóa đơn khi đặt trước hoặc chốt đơn qua Zalo hôm nay!",
          qrBankId: SHOP_ENV.bankId,
          qrAccountNumber: SHOP_ENV.accountNumber,
          qrAccountName: SHOP_ENV.accountName,
          zaloUrl: SHOP_ENV.zaloPhone ? `https://zalo.me/${SHOP_ENV.zaloPhone}` : "",
          isAcceptingOrders: true,
        },
      });
    }

    return {
      ...setting,
      hotline: SHOP_ENV.hotline || setting.hotline,
      qrBankId: SHOP_ENV.bankId || setting.qrBankId,
      qrAccountNumber: SHOP_ENV.accountNumber || setting.qrAccountNumber,
      qrAccountName: SHOP_ENV.accountName || setting.qrAccountName,
      zaloUrl: SHOP_ENV.zaloPhone ? `https://zalo.me/${SHOP_ENV.zaloPhone}` : setting.zaloUrl,
      isBankLocked: true,
      isClosedToday: setting.closedDate === todayVN(),
    };
  },

  async updateSettings(body: any) {
    // Chỉ cho phép các trường có trong DB (client gửi lại cả isBankLocked, updatedAt... gây lỗi Prisma)
    const safeUpdateData: Record<string, any> = {};
    for (const key of EDITABLE_FIELDS) {
      if (body?.[key] !== undefined) safeUpdateData[key] = body[key];
    }
    if (safeUpdateData.closedDate !== undefined) {
      // Chỉ nhận "today" (đóng cửa hôm nay) hoặc "" (mở lại); giá trị cũ gửi lại từ form bị bỏ qua
      if (safeUpdateData.closedDate === "today") safeUpdateData.closedDate = todayVN();
      else if (safeUpdateData.closedDate !== "") delete safeUpdateData.closedDate;
    }
    if (safeUpdateData.theme !== undefined && !THEMES.includes(safeUpdateData.theme)) {
      delete safeUpdateData.theme;
    }

    const updated = await prisma.storeSetting.upsert({
      where: { id: "default" },
      update: safeUpdateData,
      create: {
        id: "default",
        ...safeUpdateData,
        qrBankId: SHOP_ENV.bankId,
        qrAccountNumber: SHOP_ENV.accountNumber,
        qrAccountName: SHOP_ENV.accountName,
      },
    });

    return {
      ...updated,
      hotline: SHOP_ENV.hotline || updated.hotline,
      qrBankId: SHOP_ENV.bankId || updated.qrBankId,
      qrAccountNumber: SHOP_ENV.accountNumber || updated.qrAccountNumber,
      qrAccountName: SHOP_ENV.accountName || updated.qrAccountName,
      zaloUrl: SHOP_ENV.zaloPhone ? `https://zalo.me/${SHOP_ENV.zaloPhone}` : updated.zaloUrl,
      isBankLocked: true,
      isClosedToday: updated.closedDate === todayVN(),
    };
  },
};
