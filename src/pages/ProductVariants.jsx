import { useParams } from "react-router-dom";
import ProductVariantsFeature from "../components/products/ProductVariants.jsx";

const ProductVariants = () => {
  const { productId } = useParams();
  return <ProductVariantsFeature productId={productId} />;
};

export default ProductVariants;
