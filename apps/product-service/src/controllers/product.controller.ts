import prisma from '@ecommerce/prisma';
import { NextFunction, Request, Response } from 'express';
import { ValidationError, NotFoundError } from '@ecommerce/error-handler';
import { imagekit } from '../config/imagekit';
import { Prisma } from '@prisma/client';

export const getCategories = async (
  _req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const config = await prisma.site_config.findFirst();
    if (!config) {
      return next(new NotFoundError('Site configuration not found'));
    }
    return res.status(200).json({
      success: true,
      message: 'Categories fetched successfully',
      categories: config?.categories,
      subCategories: config?.subCategories,
    });
  } catch (error) {
    return next(error);
  }
};

// Create discount codes
export const createDiscountCodes = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { public_name, discountType, discountValue, discountCode } = req.body;

    if (
      !public_name ||
      !discountType ||
      discountValue === undefined ||
      !discountCode
    ) {
      return next(new ValidationError('Missing required fields!'));
    }

    const sellerId = req.seller?.id;

    if (!sellerId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const isDiscountCodeExist = await prisma.discount_codes.findUnique({
      where: { discountCode },
    });

    if (isDiscountCodeExist) {
      return next(
        new ValidationError(
          'Discount code already available please use a different code!',
        ),
      );
    }

    const discount_code = await prisma.discount_codes.create({
      data: {
        public_name,
        discountType,
        discountValue: Number(discountValue),
        discountCode,
        sellerId,
      },
    });

    return res.status(201).json({
      success: true,
      discount_code,
    });
  } catch (error) {
    return next(error);
  }
};

// Get discount codes
export const getDiscountCodes = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const sellerId = req.seller?.id;

    if (!sellerId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const discountCodes = await prisma.discount_codes.findMany({
      where: {
        sellerId,
      },
    });

    return res.status(200).json({
      success: true,
      discountCodes,
    });
  } catch (error) {
    return next(error);
  }
};

// Delete discount code
export const deleteDiscountCode = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const id = req.params.id;
    const sellerId = req.seller?.id;

    if (!id) {
      return next(new ValidationError('Discount code id is required'));
    }

    if (!sellerId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const discountCode = await prisma.discount_codes.findUnique({
      where: { id },
      select: {
        id: true,
        sellerId: true,
      },
    });

    if (!discountCode) {
      return next(new NotFoundError('Discount code not found!'));
    }

    if (discountCode.sellerId !== sellerId) {
      return next(new ValidationError('Unauthorized access!'));
    }

    await prisma.discount_codes.delete({
      where: { id },
    });

    return res.status(200).json({
      success: true,
      message: 'Discount code successfully deleted',
    });
  } catch (error) {
    return next(error);
  }
};

// Upload product image
export const uploadProductImage = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { fileName } = req.body;

    if (!fileName) {
      return next(new ValidationError('Image file is required'));
    }

    const response = await imagekit.files.upload({
      file: fileName,
      fileName: `product-${Date.now()}.jpg`,
      folder: '/products',
    });

    return res.status(201).json({
      success: true,
      file_url: response.url,
      fileId: response.fileId,
    });
  } catch (error) {
    return next(error);
  }
};

// Delete product image
export const deleteProductImage = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { fileId } = req.body;

    if (!fileId) {
      return next(new ValidationError('fileId is required'));
    }

    await imagekit.files.delete(fileId);

    return res.status(200).json({
      success: true,
      message: 'Product image successfully deleted',
    });
  } catch (error) {
    return next(error);
  }
};

// Create Product
export const createProduct = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const {
      title,
      description,
      detailed_description,
      warranty,
      custom_specifications,
      slug,
      tags,
      cash_on_delivery,
      brand,
      video_url,
      category,
      colors,
      sizes,
      discountCodes,
      stock,
      sale_price,
      regular_price,
      subCategory,
      customProperties,
      images,
    } = req.body;


    if (
      !title ||
      !slug ||
      !description ||
      !category ||
      !subCategory ||
      sale_price === undefined ||
      regular_price === undefined ||
      stock === undefined ||
      !tags ||
      !Array.isArray(images)
    ) {
      return next(new ValidationError('Missing required fields!'));
    }

    const normalizedTags = Array.isArray(tags)
      ? tags
      : String(tags)
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean);

    const normalizedImages = images
      .filter((img) => img && img.fileId && img.file_url)
      .map((img) => ({
        file_id: img.fileId,
        url: img.file_url,
      }));

    const normalizedDiscountCodes = Array.isArray(discountCodes)
      ? discountCodes
      : [];

    const shopId = req.seller?.shop?.id;

    if (!shopId) {
      return next(new NotFoundError('Seller shop not found'));
    }

    const newProduct = await prisma.products.create({
      data: {
        title,
        short_description: description,
        detailed_description,
        warranty,
        cashOnDelivery: cash_on_delivery,
        slug,
        shopId,
        tags: normalizedTags,
        brand,
        video_url,
        category,
        subCategory,
        colors: Array.isArray(colors) ? colors : [],
        sizes: Array.isArray(sizes) ? sizes : [],
        discount_codes: normalizedDiscountCodes,
        stock: Number(stock),
        sale_price: Number(sale_price),
        regular_price: Number(regular_price),
        custom_properties: customProperties || {},
        custom_specifications: custom_specifications || {},
        images: {
          create: normalizedImages,
        },
      },
      include: {
        images: true,
      },
    });

    return res.status(201).json({
      success: true,
      newProduct,
    });
  } catch (error) {
    return next(error);
  }
};
// Get Shop Products
export const getShopProducts = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const shopId = req.seller?.shop?.id;

    if (!shopId) {
      return next(new NotFoundError('Seller shop not found'));
    }

    const products = await prisma.products.findMany({
      where: {
        shopId,
        isDeleted: false,
      },
      include: {
        images: true,
      },
    });

    return res.status(200).json({
      success: true,
      products,
    });
  } catch (error) {
    return next(error);
  }
};

// Delete Product
export const deleteProduct = async (
  req: Request<{ productId: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const productId = req.params.productId;
    const shopId = req.seller?.shop?.id;

    if (!productId) {
      return next(new ValidationError('Product id is required'));
    }

    if (!shopId) {
      return next(new NotFoundError('Seller shop not found'));
    }

    const product = await prisma.products.findUnique({
      where: {
        id: productId,
      },
      select: {
        id: true,
        shopId: true,
        isDeleted: true,
      },
    });

    if (!product) {
      return next(new NotFoundError('Product not found'));
    }

    if (product.shopId !== shopId) {
      return next(new ValidationError('Unauthorized action'));
    }

    if (product.isDeleted) {
      return next(new ValidationError('Product is already deleted'));
    }

    const deletedProduct = await prisma.products.update({
      where: {
        id: productId,
      },
      data: {
        isDeleted: true,
        deletedAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    return res.status(200).json({
      success: true,
      message:
        'Product is scheduled for deletion in 24 hours. You can restore it within this time.',
      deletedAt: deletedProduct.deletedAt,
    });
  } catch (error) {
    return next(error);
  }
};

// Restore Product
export const restoreProduct = async (
  req: Request<{ productId: string }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const productId = req.params.productId;
    const shopId = req.seller?.shop?.id;

    if (!productId) {
      return next(new ValidationError('Product id is required'));
    }

    if (!shopId) {
      return next(new NotFoundError('Seller shop not found'));
    }

    const product = await prisma.products.findUnique({
      where: {
        id: productId,
      },
      select: {
        id: true,
        shopId: true,
        isDeleted: true,
      },
    });

    if (!product) {
      return next(new NotFoundError('Product not found'));
    }

    if (product.shopId !== shopId) {
      return next(new ValidationError('Unauthorized action'));
    }

    if (!product.isDeleted) {
      return next(new ValidationError('Product is not in deleted state'));
    }

    await prisma.products.update({
      where: {
        id: productId,
      },
      data: {
        isDeleted: false,
        deletedAt: null,
      },
    });

    return res.status(200).json({
      success: true,
      message: 'Product successfully restored!',
    });
  } catch (error) {
    return next(error);
  }
};

//Get All Products
export const getAllProducts = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 1;
    const skip = (page - 1) * limit;
    const type = req.query.type;
    const baseFilter = {
      OR: [
        {
          starting_date: null,
        },
        { ending_date: null },
      ],
    };
    const orderBy: Prisma.productsOrderByWithRelationInput =
      type === 'latest'
        ? { createdAt: 'desc' as Prisma.SortOrder }
        : { total_sales: 'desc' as Prisma.SortOrder };
    const [products, total, top10Products] = await Promise.all([
      prisma.products.findMany({
        skip,
        take: limit,
        where: baseFilter,
        orderBy,
        include: {
          images: true,
          shop: true,
        },
      }),
      prisma.products.count({
        where: baseFilter,
      }),
      prisma.products.findMany({
        take: 10,
        where: baseFilter,
        orderBy,
      }),
    ]);

    res.status(200).json({
      products,
      top10By: type === 'latest' ? 'latest' : 'topSales',
      top10Products,
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Error fetching all products:', error);
    return next(error);
  }
};

export const getAllEvents = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 1;
    const skip = (page - 1) * limit;
    const type = req.query.type;
    const baseFilter = {
      AND: [
        {
          starting_date: {
            not: null,
          },
        },
        { ending_date: {
            not: null,
          },
        },
      ],
    };
    const orderBy: Prisma.productsOrderByWithRelationInput =
      type === 'latest'
        ? { createdAt: 'desc' as Prisma.SortOrder }
        : { total_sales: 'desc' as Prisma.SortOrder };
    const [products, total, top10Products] = await Promise.all([
      prisma.products.findMany({
        skip,
        take: limit,
        where: baseFilter,
        orderBy,
        include: {
          images: true,
          shop: true,
        },
      }),
      prisma.products.count({
        where: baseFilter,
      }),
      prisma.products.findMany({
        take: 10,
        where: baseFilter,
        orderBy,
      }),
    ]);

    res.status(200).json({
      products,
      top10By: type === 'latest' ? 'latest' : 'topSales',
      top10Products,
      total,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return next(error);
  }
};

export const getProductDetails = async (
  req: Request<{
    slug: string;
  }>,
  res: Response,
  next: NextFunction,
) => {
  try {
    const slug = req.params.slug;
    const product = await prisma.products.findUnique({
      where: {
        slug,
      },
      include: {
        images: true,
        shop: true,
      },
    });
    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    return next(error);
  }
};

export const getFilteredProducts = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const {
      priceRange = '0,10000',
      categories,
      colors,
      sizes,
      q = '',
      page = '1',
      limit = '12',
    } = req.query;

    const parsedPage = Math.max(1, Number(page) || 1);
    const parsedLimit = Math.min(100, Math.max(1, Number(limit) || 12));

    const parsedPriceRange = String(priceRange)
      .split(',')
      .map(Number);

    const minPrice = parsedPriceRange[0] ?? 0;
    const maxPrice = parsedPriceRange[1] ?? 10000;

    const parseArray = (value: unknown): string[] => {
      if (!value) return [];

      if (Array.isArray(value)) {
        return value.flatMap((item) => String(item).split(','));
      }

      return String(value)
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    };

    const categoryList = parseArray(categories);
    const colorList = parseArray(colors);
    const sizeList = parseArray(sizes);

    const searchTerm = String(q).trim();

    const filters: any = {
      isDeleted: false,
      status: 'Active',
      starting_date: null,
      sale_price: {
        gte: minPrice,
        lte: maxPrice,
      },
    };

    if (categoryList.length > 0) {
      filters.category = {
        in: categoryList,
      };
    }

    if (colorList.length > 0) {
      filters.colors = {
        hasSome: colorList,
      };
    }

    if (sizeList.length > 0) {
      filters.sizes = {
        hasSome: sizeList,
      };
    }

    if (searchTerm) {
      filters.OR = [
        {
          title: {
            contains: searchTerm,
            mode: 'insensitive',
          },
        },
        {
          short_description: {
            contains: searchTerm,
            mode: 'insensitive',
          },
        },
        {
          brand: {
            contains: searchTerm,
            mode: 'insensitive',
          },
        },
      ];
    }

    const skip = (parsedPage - 1) * parsedLimit;

    const [products, total] = await Promise.all([
      prisma.products.findMany({
        where: filters,
        skip,
        take: parsedLimit,
        include: {
          images: true,
          shop: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),

      prisma.products.count({
        where: filters,
      }),
    ]);

    return res.status(200).json({
      success: true,
      products,
      pagination: {
        total,
        page: parsedPage,
        limit: parsedLimit,
        totalPages: Math.ceil(total / parsedLimit),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getFilteredEvents = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const {
      priceRange = [0, 10000],
      categories = [],
      colors = [],
      sizes = [],
      page = 1,
      limit = 12,
    } = req.query;
    const parsedPriceRange =
      typeof priceRange === 'string'
        ? priceRange.split(',').map(Number)
        : [0, 10000];
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);
    const skip = parsedLimit * (parsedPage - 1);
    const filters: Record<string, any> = {
      sale_price: {
        gte: parsedPriceRange[0],
        lte: parsedPriceRange[1],
      },
      NOT: {
        starting_date: null,
      },
    };
    if (categories && (categories as string[]).length > 0) {
      filters['category'] = {
        in: Array.isArray(categories)
          ? categories
          : String(categories).split(','),
      };
    }
    if (colors && (colors as string[]).length > 0) {
      filters['colors'] = {
        hasSome: Array.isArray(colors) ? colors : String(colors).split(','),
      };
    }
    if (sizes && (sizes as string[]).length > 0) {
      filters['sizes'] = {
        hasSome: Array.isArray(sizes) ? sizes : String(sizes).split(','),
      };
    }
    const [products, total] = await Promise.all([
      prisma.products.findMany({
        where: filters,
        skip,
        take: parsedLimit,
        include: {
          images: true,
          shop: true,
        },
      }),
      prisma.products.count({
        where: filters,
      }),
    ]);
    const totalPages = Math.ceil(total / parsedLimit);
    res.status(200).json({
      products,
      pagination: {
        total,
        page: parsedPage,
        totalPages,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getFilteredShops = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { categories = [], countries = [], page = 1, limit = 12 } = req.query;
    const parsedPage = Number(page);
    const parsedLimit = Number(limit);
    const skip = parsedLimit * (parsedPage - 1);
    const filters: Record<string, any> = {};
    if (categories && (categories as string[]).length > 0) {
      filters['category'] = {
        in: Array.isArray(categories)
          ? categories
          : String(categories).split(','),
      };
    }
    if (countries && (countries as string[]).length > 0) {
      filters['country'] = {
        in: Array.isArray(countries) ? countries : String(countries).split(','),
      };
    }

    const [shops, total] = await Promise.all([
      prisma.shop.findMany({
        where: filters,
        skip,
        take: parsedLimit,
        include: {
          seller: true,
          products: true,
          reviews: true,
          avatar: true,
        },
      }),
      prisma.shop.count({
        where: filters,
      }),
    ]);
    const totalPages = Math.ceil(total / parsedLimit);
    res.status(200).json({
      shops,
      pagination: {
        total,
        page: parsedPage,
        totalPages,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const searchProducts = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const query = req.query.q as string;
    if (!query || query.trim() === '') {
      return next(new ValidationError('Search query is required'));
    }
    const products = await prisma.products.findMany({
      where: {
        OR: [
          {
            title: { contains: query, mode: 'insensitive' },
          },
          {
            short_description: { contains: query, mode: 'insensitive' },
          },
        ],
      },
      select: {
        id: true,
        title: true,
        slug: true,
      },
      take: 10,
      orderBy: {
        createdAt: 'desc',
      },
    });
    res.status(200).json({
      success: true,
      products,
    });
  } catch (error) {
    return next(error);
  }
};


export const topShops = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const topShopSales = await prisma.products.groupBy({
      by: ['shopId'],
      where: {
        isDeleted: false,
        status: 'Active',
      },
      _sum: {
        total_sales: true,
      },
      orderBy: {
        _sum: {
          total_sales: 'desc',
        },
      },
      take: 10,
    });

    const shopIds = topShopSales.map((item) => item.shopId);

    const shops = await prisma.shop.findMany({
      where: {
        id: {
          in: shopIds,
        },
      },
      select: {
        id: true,
        name: true,
        avatar: {
          select: {
            url: true,
          },
        },
        coverBanner: true,
        category: true,
        address: true,
        rating: true,
        bio: true,
      },
    });

    const shopsWithSales = shops
      .map((shop) => {
        const sales = topShopSales.find(
          (item) => item.shopId === shop.id,
        );

        return {
          ...shop,
          totalSales: sales?._sum.total_sales ?? 0,
        };
      })
      .sort((a, b) => b.totalSales - a.totalSales);

    res.status(200).json({
      success: true,
      shops: shopsWithSales,
    });
  } catch (error) {
    return next(error);
  }
};



export const getSellerDetails = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    if (!id) {
      return next(new ValidationError("Shop ID is required"));
    }

    const shop = await prisma.shop.findUnique({
      where: { id },
      include: {
        avatar: true,
        seller: {
          select: {
            id: true,
            name: true,
            country: true,
            createdAt: true,
          },
        },
        products: {
          where: {
            isDeleted: false,
          },
          include: {
            images: true,
          },
          orderBy: {
            createdAt: "desc",
          },
        },
        reviews: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatar: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    if (!shop) {
      return next(new NotFoundError("Shop not found"));
    }

    const followersCount = await prisma.followers.count({
      where: {
        shopId: shop.id,
      },
    });

    return res.status(200).json({
      success: true,
      shop,
      followersCount,
    });
  } catch (error) {
    return next(error);
  }
};




export const getSellerProducts = async (
  req: Request<{ shopId: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { shopId } = req.params;
    const page = Math.max(parseInt(String(req.query.page || "1"), 10) || 1, 1);
    const limit = Math.max(
      parseInt(String(req.query.limit || "10"), 10) || 10,
      1
    );
    const skip = (page - 1) * limit;

    if (!shopId) {
      return next(new ValidationError("Shop ID is required"));
    }

    const [products, total] = await Promise.all([
      prisma.products.findMany({
        where: {
          shopId,
          isDeleted: false,
          OR: [{ starting_date: null }, { ending_date: null }],
        },
        skip,
        take: limit,
        include: {
          images: true,
          shop: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      }),
      prisma.products.count({
        where: {
          shopId,
          isDeleted: false,
          OR: [{ starting_date: null }, { ending_date: null }],
        },
      }),
    ]);

    return res.status(200).json({
      success: true,
      products,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const getSellerEvents = async (
  req: Request<{ shopId: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { shopId } = req.params;
    const page = Math.max(parseInt(String(req.query.page || "1"), 10) || 1, 1);
    const limit = Math.max(
      parseInt(String(req.query.limit || "10"), 10) || 10,
      1
    );
    const skip = (page - 1) * limit;

    if (!shopId) {
      return next(new ValidationError("Shop ID is required"));
    }

    const [products, total] = await Promise.all([
      prisma.products.findMany({
        where: {
          shopId,
          isDeleted: false,
          starting_date: { not: null },
          ending_date: { not: null },
        },
        skip,
        take: limit,
        include: {
          images: true,
          shop: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      }),
      prisma.products.count({
        where: {
          shopId,
          isDeleted: false,
          starting_date: { not: null },
          ending_date: { not: null },
        },
      }),
    ]);

    return res.status(200).json({
      success: true,
      products,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const checkIsFollowing = async (
  req: Request<{ shopId: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { shopId } = req.params;
    const userId = (req as Request & { user?: { id?: string } }).user?.id;

    if (!shopId) {
      return next(new ValidationError("Shop ID is required"));
    }

    if (!userId) {
      return res.status(200).json({
        success: true,
        isFollowing: null,
      });
    }

    const record = await prisma.followers.findFirst({
      where: {
        userId,
        shopId,
      },
    });

    return res.status(200).json({
      success: true,
      isFollowing: record,
    });
  } catch (error) {
    return next(error);
  }
};

export const followShop = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { shopId } = req.body as { shopId?: string };
    const userId = (req as Request & { user?: { id?: string } }).user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (!shopId) {
      return next(new ValidationError("Shop ID is required"));
    }

    const existing = await prisma.followers.findFirst({
      where: { userId, shopId },
    });

    if (existing) {
      return res.status(200).json({
        success: true,
        message: "Already following shop",
        follower: existing,
      });
    }

    const follower = await prisma.followers.create({
      data: {
        userId,
        shopId,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Shop followed successfully",
      follower,
    });
  } catch (error) {
    return next(error);
  }
};

export const unfollowShop = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { shopId } = req.body as { shopId?: string };
    const userId = (req as Request & { user?: { id?: string } }).user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
    }

    if (!shopId) {
      return next(new ValidationError("Shop ID is required"));
    }

    await prisma.followers.deleteMany({
      where: {
        userId,
        shopId,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Shop unfollowed successfully",
    });
  } catch (error) {
    return next(error);
  }
};

export const trackShopVisit = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { userId, shopId, action, country, city, device } = req.body as {
      userId?: string;
      shopId?: string;
      action?: string;
      country?: string;
      city?: string;
      device?: string;
    };

    if (!shopId) {
      return next(new ValidationError("Shop ID is required"));
    }

    if (userId) {
      await prisma.uniqueShopVisitors.upsert({
        where: {
          userId_shopId: {
            userId,
            shopId,
          },
        },
        update: {
          visitedAt: new Date(),
        },
        create: {
          userId,
          shopId,
        },
      });
    }

    return res.status(200).json({
      success: true,
      tracked: {
        userId: userId ?? null,
        shopId,
        action: action || "shop_visit",
        country: country ?? null,
        city: city ?? null,
        device: device ?? null,
      },
    });
  } catch (error) {
    return next(error);
  }
};