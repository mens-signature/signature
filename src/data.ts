import type { Category, Product } from "./types";

export const heroImage =
  "https://img.magnific.com/free-photo/beautiful-shot-pretty-male-sitting-comfortably-front-his-house_181624-43288.jpg?semt=ais_hybrid&w=740&q=80";

export const initialCategories: Category[] = [
  { id: "panjabi", name: "পাঞ্জাবি" },
  { id: "panjabi-solid", name: "সলিড কালার", parentId: "panjabi" },
  { id: "panjabi-embroidered", name: "এম্ব্রয়ডারি", parentId: "panjabi" },
  { id: "shirt", name: "শার্ট" },
  { id: "shirt-casual", name: "ক্যাজুয়াল", parentId: "shirt" },
  { id: "shirt-formal", name: "স্মার্ট ফরমাল", parentId: "shirt" },
  { id: "polo", name: "পোলো টি-শার্ট" },
  { id: "polo-cotton", name: "কটন পোলো", parentId: "polo" },
  { id: "polo-textured", name: "টেক্সচার্ড পোলো", parentId: "polo" },
  { id: "jacket", name: "জ্যাকেট" },
  { id: "jacket-bomber", name: "বোম্বার", parentId: "jacket" },
  { id: "jacket-overshirt", name: "ওভারশার্ট", parentId: "jacket" },
];

const panjabiImage =
  "https://objectstorage.ap-singapore-1.oraclecloud.com/n/aximxvolvk6d/b/sailorbucket/o/uploads/all/VdZrfqHGB2Nv19XHscZe5rO9aHFK0APA7LS8EMMR.jpg";
const shirtImage =
  "https://easyfashion.com.bd/wp-content/uploads/2026/03/3Y2A6753-Editmyth-studio-2026.webp";
const poloImage =
  "https://www.stedman.eu/public/images/products/2026-SM/ST9060/ST9060_model.jpg";
const jacketImage =
  "https://ecstasybd.com/all-images/product/Product-Image-1796989741.jpg";

export const initialProducts: Product[] = [
  {
    id: "ms-panjabi-01",
    name: "Heritage Cotton Panjabi",
    description:
      "নরম প্রিমিয়াম কটন, পরিষ্কার সেলাই আর স্বাচ্ছন্দ্যের কাট। উৎসব ও প্রতিদিনের পরিপাটি সাজে মানানসই।",
    categoryId: "panjabi",
    subcategoryId: "panjabi-solid",
    price: 1890,
    compareAt: 2250,
    image: panjabiImage,
    stock: { M: 6, L: 8, XL: 5, XXL: 2 },
    isNew: true,
    isFeatured: true,
    active: true,
  },
  {
    id: "ms-panjabi-02",
    name: "Signature Embroidered Panjabi",
    description:
      "কলারে সূক্ষ্ম কাজ, হালকা কাপড় এবং সাবলীল ঐতিহ্যবাহী সিলুয়েট।",
    categoryId: "panjabi",
    subcategoryId: "panjabi-embroidered",
    price: 2190,
    image: panjabiImage,
    stock: { M: 3, L: 6, XL: 4, XXL: 1 },
    isNew: true,
    isFeatured: true,
    active: true,
  },
  {
    id: "ms-shirt-01",
    name: "Everyday Oxford Shirt",
    description:
      "শ্বাস-প্রশ্বাস চলাচল করে এমন কটন, আরামদায়ক কলার এবং স্মার্ট রেগুলার ফিট।",
    categoryId: "shirt",
    subcategoryId: "shirt-casual",
    price: 1490,
    compareAt: 1690,
    image: shirtImage,
    stock: { M: 5, L: 7, XL: 4, XXL: 2 },
    isNew: false,
    isFeatured: true,
    active: true,
  },
  {
    id: "ms-shirt-02",
    name: "Sandstone Formal Shirt",
    description: "কাজের দিন থেকে সন্ধ্যার আড্ডা—পরিষ্কার কাটের বহুমুখী শার্ট।",
    categoryId: "shirt",
    subcategoryId: "shirt-formal",
    price: 1590,
    image: shirtImage,
    stock: { M: 2, L: 5, XL: 4, XXL: 1 },
    isNew: true,
    isFeatured: false,
    active: true,
  },
  {
    id: "ms-polo-01",
    name: "Forest Knit Polo",
    description:
      "নরম পিকে-কটন ফ্যাব্রিক, ক্লাসিক কলার আর হালকা স্ট্রেচের আরাম।",
    categoryId: "polo",
    subcategoryId: "polo-cotton",
    price: 990,
    compareAt: 1190,
    image: poloImage,
    stock: { M: 8, L: 10, XL: 7, XXL: 3 },
    isNew: false,
    isFeatured: true,
    active: true,
  },
  {
    id: "ms-polo-02",
    name: "Textured Classic Polo",
    description: "টেক্সচার্ড নিট আর মিনিমাল ফিনিশে প্রতিদিনের সহজ স্টাইল।",
    categoryId: "polo",
    subcategoryId: "polo-textured",
    price: 1150,
    image: poloImage,
    stock: { M: 4, L: 6, XL: 5, XXL: 1 },
    isNew: true,
    isFeatured: false,
    active: true,
  },
  {
    id: "ms-jacket-01",
    name: "Olive Signature Bomber",
    description:
      "হালকা বোম্বার জ্যাকেট; নরম আস্তর, মজবুত জিপ এবং আরামদায়ক রিবড কাফ।",
    categoryId: "jacket",
    subcategoryId: "jacket-bomber",
    price: 2650,
    compareAt: 2990,
    image: jacketImage,
    stock: { M: 2, L: 4, XL: 4, XXL: 2 },
    isNew: true,
    isFeatured: true,
    active: true,
  },
  {
    id: "ms-jacket-02",
    name: "Deep Green Overshirt",
    description:
      "জ্যাকেটের মতো পরুন, শার্টের মতো আরাম—লেয়ারিংয়ের জন্য সহজ একটি পছন্দ।",
    categoryId: "jacket",
    subcategoryId: "jacket-overshirt",
    price: 2250,
    image: jacketImage,
    stock: { M: 3, L: 5, XL: 3, XXL: 1 },
    isNew: false,
    isFeatured: false,
    active: true,
  },
];
