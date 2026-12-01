import React, { useCallback, useEffect } from 'react';
import { HutsButton } from '../components/common/HutsButton';
import { PreFooterBanner } from '../components/home/PreFooterBanner';
import { Footer } from '../components/common/Footer';
import { getLenis } from '../utils/smoothScroll';

export interface NotFoundPageProps {
  withLayoutChrome?: boolean;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ withLayoutChrome = true }) => {
  useEffect(() => {
    document.title = 'Error - Page Not Found — TIE';
    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  const goHome = useCallback((e?: React.MouseEvent) => {
    if (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      e.preventDefault();
    }
    window.history.pushState({}, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
    const lenis = getLenis();
    if (lenis) {
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, []);

  return (
    <div className="bg-[#FAF7ED] text-[#1E1414] font-sans selection:bg-[#CBE282] selection:text-[#0C310A]">
      <section className="four-oh-four relative overflow-x-clip bg-[#FAF7ED] min-h-[78dvh] pt-[clamp(8.5rem,7rem+4vw,11rem)] pb-[clamp(4rem,3rem+3vw,6rem)] px-[clamp(1.5rem,3.75587vw+0.619718rem,4rem)] flex flex-col items-center justify-center gap-12 text-center">
        {/* 1. Minh họa vector svg.cat phong cách nét vẽ tay HUTS */}
        <svg
          width="323"
          height="302"
          viewBox="0 0 323 302"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="cat max-h-[30dvh] w-auto max-w-[clamp(13rem,10.5rem+8vw,19rem)] select-none"
        >
          {/* Đế cỏ mảnh đỡ dáng ngồi */}
          <path
            d="M78 269C126 265 204 265 262 269"
            stroke="#D5E798"
            strokeWidth="6"
            strokeLinecap="round"
          />

          {/* Khối nền màu xanh cốm nhạt #D5E798 cho đuôi, thân ngồi và đầu mèo */}
          <path
            d="M96 244C62 240 44 212 48 176C52 142 36 122 25 104C15 88 18 65 31 61C43 57 52 71 49 87C46 104 65 126 68 158C71 186 76 208 98 216C98 178 118 142 154 128C164 124 172 122 178 122C174 111 174 96 182 86L183 60C183 56 188 54 191 57L209 76C215 74 223 74 229 76L247 59C250 56 255 58 255 62L254 88C262 100 262 117 253 129C249 135 244 139 238 143C248 164 252 194 248 225C245 245 239 258 232 264C223 267 208 268 198 264C191 268 176 268 168 263C144 266 112 262 96 244Z"
            fill="#D5E798"
          />

          {/* Điểm nhấn mặt trong tai & ngực kem dịu */}
          <path d="M189 70L202 82L188 86Z" fill="#FAF7ED" />
          <path d="M248 72L236 83L249 87Z" fill="#FAF7ED" />
          <path
            d="M196 154C212 162 222 184 220 212C219 226 212 238 202 242C194 234 190 216 190 194C190 176 192 162 196 154Z"
            fill="#FAF7ED"
            fillOpacity="0.55"
          />

          {/* Đường viền đuôi cong uốn lượn bên trái */}
          <path
            d="M95 242C61 238 43 210 47 174C50 144 35 123 24 103C15 86 19 64 31 61C43 58 51 71 48 86C45 104 65 126 68 158C71 186 76 208 98 215"
            stroke="#57772E"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Vằn mướp mảnh dọc đuôi */}
          <path
            d="M27 81C33 79 40 80 46 84M39 114C46 111 52 112 56 117M50 154C57 151 63 152 67 156M55 194C62 190 69 191 74 195"
            stroke="#57772E"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Dáng lưng, đùi sau và chân sau gập gọn */}
          <path
            d="M99 246C91 215 96 168 126 142C143 128 162 123 179 124"
            stroke="#57772E"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M114 234C108 210 116 184 136 174C152 166 167 175 169 194C171 213 163 236 150 250C138 261 114 261 101 248"
            stroke="#57772E"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Vằn mướp trên lưng */}
          <path
            d="M126 145C134 152 140 160 143 168M144 134C151 142 156 150 158 159M162 128C167 136 170 144 171 152"
            stroke="#57772E"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* Ngực, hai chân trước và bàn chân gọn gàng */}
          <path
            d="M238 143C251 164 254 196 248 228C245 245 239 258 231 264C223 268 209 267 204 260C201 255 204 248 211 247"
            stroke="#57772E"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M214 178C216 205 214 236 207 259"
            stroke="#57772E"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M189 175C187 204 188 236 196 259C191 267 176 268 169 262C163 257 166 248 175 247"
            stroke="#57772E"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M150 256C157 259 164 260 170 260M178 263V256M186 263V257M215 263V256M223 263V257"
            stroke="#57772E"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Đường nét đầu & hai tai nhọn đặc trưng */}
          <path
            d="M182 134C172 122 172 100 182 86L183 60C183 56 188 54 191 57L209 76C215 74 223 74 229 76L247 59C250 56 255 58 255 62L254 88C263 101 262 121 250 134C240 144 227 149 216 149C203 149 191 143 182 134Z"
            stroke="#57772E"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Nét viền trong tai & vằn trán chữ M */}
          <path
            d="M189 70L202 82M248 72L236 83M211 81V89M218 79V90M225 81V89"
            stroke="#57772E"
            strokeWidth="2.1"
            strokeLinecap="round"
          />

          {/* Đôi mắt tròn tò mò + đồng tử xanh rêu đậm #0C310A */}
          <path
            d="M196 105C200 100 208 100 212 105"
            stroke="#57772E"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="204" cy="107" r="3.6" fill="#0C310A" />
          <circle cx="205.2" cy="105.6" r="1.1" fill="#FAF7ED" />

          <path
            d="M225 106C229 101 237 101 241 106"
            stroke="#57772E"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="233" cy="108" r="3.6" fill="#0C310A" />
          <circle cx="234.2" cy="106.6" r="1.1" fill="#FAF7ED" />

          {/* Mũi tam giác nhỏ & miệng mèo tinh nghịch */}
          <path
            d="M214 117H222L218 122Z"
            fill="#57772E"
            stroke="#57772E"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M218 122C217 127 212 129 208 127M218 122C219 127 224 129 228 127"
            stroke="#57772E"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Râu mèo vẽ tay hai bên */}
          <path
            d="M190 116C176 113 163 113 151 115M189 123C175 123 162 126 152 131M192 129C181 133 172 138 165 144"
            stroke="#57772E"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M246 116C260 113 274 113 286 115M247 123C261 123 273 126 283 131M244 129C255 133 264 138 271 144"
            stroke="#57772E"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Nét cỏ nhỏ bên chân phải */}
          <path
            d="M266 266C268 258 272 252 276 248M271 266C275 260 280 256 286 254"
            stroke="#57772E"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>

        {/* 2. Khối nội dung 404 ERROR + tiêu đề + CTA quay về trang chủ */}
        <div className="content relative flex flex-col items-center text-center">
          <p className="font-sans text-[12.5px] md:text-[13px] tracking-[0.06em] uppercase text-[#664A42] mb-4">
            404 ERROR
          </p>
          <h1 className="huts-h1 text-[#0C310A] leading-[1.05]">Page not found</h1>
          <div className="mt-8">
            <HutsButton variant="primary" withArrow href="/" onClick={goHome}>
              Go Back Home
            </HutsButton>
          </div>
        </div>

        {/* 3. Vector trang trí svg.arrow nét vẽ tay mảnh màu xanh rêu #57772E */}
        <svg
          width="91"
          height="88"
          viewBox="0 0 91 88"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="arrow w-[76px] md:w-[91px] h-auto mt-2 select-none"
        >
          <path
            d="M78 76C63 79 44 74 37 60C31 48 39 32 51 34C61 36 62 50 51 54C37 59 22 45 23 27C23.5 18 26 12 31 7"
            stroke="#57772E"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M19 15C24 12 28 9 31.5 6C32.5 11 34.5 16.5 38.5 21"
            stroke="#57772E"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </section>

      {withLayoutChrome && (
        <div className="relative z-20">
          <PreFooterBanner />
          <Footer hasPreFooter />
        </div>
      )}
    </div>
  );
};

export default NotFoundPage;
