import React from "react";

export default function Impact() {
  return (
    <div className="pt-24"> {/* offset for fixed navbar */}
      {/* Seed to Success */}
      <section className="py-16 bg-[#fdf6ec] text-center">
        <h3 className="text-lg font-semibold mb-4">From Seed to Success</h3>
        <div className="flex justify-center items-center gap-6 mb-6">
          <img src="/left_crop.png" alt="left plant" className="w-10 h-10" />
          <h2 className="text-4xl md:text-5xl font-bold text-red-500">Our Impact</h2>
          <img src="/right_crop.png" alt="right plant" className="w-10 h-10" />
        </div>
        <p className="max-w-3xl mx-auto text-lg text-gray-700 leading-relaxed">
          We’ve helped thousands of people learn new skills and use the power of nature
          to nourish their land so they can build homes, feed their families and educate
          their children.
        </p>
        <p className="mt-4 text-lg text-gray-700">We want to help thousands more.</p>
      </section>

      {/* Blueprint */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-6">
          <h3 className="text-center text-lg font-semibold mb-4">Our Blueprint</h3>
          <h2 className="text-center text-4xl md:text-5xl font-bold text-red-500 mb-12">
            KrishiMitra Journey
          </h2>

          {/* Row 1 */}
          <div className="grid md:grid-cols-2 gap-10 items-center mb-16">
            <div>
              <h3 className="text-2xl font-bold mb-4">1. Water Security</h3>
              <p className="text-gray-700 mb-4">
                We work with communities to hand dig dams for irrigation and fish farming
                whilst installing wells for clean drinking water and eco-loos for improved sanitation.
              </p>
              <a href="#" className="text-red-500 font-semibold hover:underline">
                Learn more
              </a>
            </div>
            <div>
              <img src="/water.png" alt="Water Security" className="w-full rounded-lg" />
            </div>
          </div>

          {/* Row 2 */}
          <div className="grid md:grid-cols-2 gap-10 items-center mb-16">
            <div className="order-2 md:order-1">
              <img src="/green.png" alt="Farmer Training" className="w-full rounded-lg" />
            </div>
            <div className="order-1 md:order-2">
              <h3 className="text-2xl font-bold mb-4">2. Farmer Training</h3>
              <p className="text-gray-700 mb-4">
                We educate smallholders in sustainable farming, forestry and fishery through
                the use of locally available resources. “Demo plots” are created in villages
                to enable farmers to observe and replicate. Training is supplemented by visits
                from our Haller farmer trainers who regularly visit communities to offer
                support and guidance.
              </p>
              <a href="#" className="text-red-500 font-semibold hover:underline">
                Learn more
              </a>
            </div>
          </div>

          {/* Row 3 */}
          <div className="grid md:grid-cols-2 gap-10 items-center mb-16">
            <div>
              <h3 className="text-2xl font-bold mb-4">3. Scaling Through Technology</h3>
              <p className="text-gray-700 mb-4">
                We developed the Haller Farmer App to give farmers around the world access
                to best practice in resourceful and sustainable farming. It has put our farming
                expertise into the hands of thousands of farmers with the potential to reach
                millions more.
              </p>
              <a href="#" className="text-red-500 font-semibold hover:underline">
                Learn more
              </a>
            </div>
            <div>
              <img src="/scale.png" alt="Scaling Through Technology" className="w-full rounded-lg" />
            </div>
          </div>

          {/* Row 4 */}
          <div className="grid md:grid-cols-2 gap-10 items-center">
            <div className="order-2 md:order-1">
              <img src="/yellow.png" alt="Digital Tools" className="w-full rounded-lg" />
            </div>
            <div className="order-1 md:order-2">
              <h3 className="text-2xl font-bold mb-4">4. Digital Tools</h3>
              <p className="text-gray-700 mb-4">
                Through innovative tools and locally adaptable methods, we empower farmers
                with knowledge and practices that strengthen communities, improve food security
                and enhance ecological balance.
              </p>
              <a href="#" className="text-red-500 font-semibold hover:underline">
                Learn more
              </a>
            </div>
          </div>
        </div>
      </section>

      
    </div>
  );
}
