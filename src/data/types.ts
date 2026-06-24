export type ProductStatus = 'selling' | 'soldout' | 'hidden'

export interface Product {
  id: number
  name: string
  sku: string
  category: string
  price: number
  stock: number
  status: ProductStatus
  sales: number
  rating: number
  thumbnail: string
  createdAt: string
}
