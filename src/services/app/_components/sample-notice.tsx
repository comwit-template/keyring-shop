import Link from "next/link";
import { Button } from "@/lib/components/ui/button";

/** 견본 상점에서 로그인·가입·결제 결과 주소로 바로 들어왔을 때 보여 준다. */
export function SampleNotice({ title }: { title: string }) {
  return (
    <main className="shop-auth">
      <h1 className="shop-page-title">{title}</h1>
      <p className="mb-6 text-body text-soft-foreground">
        로그인 없이 주문 과정을 체험할 수 있습니다. 실제 주문 접수와 결제는
        없으며, 장바구니와 체험 주문은 이 브라우저에만 저장합니다.
      </p>
      <Button size="lg" asChild>
        <Link href="/products">상품 둘러보기</Link>
      </Button>
    </main>
  );
}
