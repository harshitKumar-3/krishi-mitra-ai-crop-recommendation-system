import React from "react";
import { useLanguage } from "../context/languageUtils";

export default function Impact() {
  const { isHindi } = useLanguage();

  const blueprintItems = isHindi
    ? [
        {
          title: "1. जल सुरक्षा",
          description:
            "हम ग्रामीण समुदायों के साथ मिलकर सिंचाई और मछली पालन के लिए छोटे बाँध और तालाब बनाने में मदद करते हैं, साथ ही स्वच्छ पीने के पानी के लिए कुएँ और बेहतर स्वच्छता के लिए पर्यावरण-अनुकूल शौचालय की व्यवस्था को बढ़ावा देते हैं।",
          img: "/water.png",
          alt: "जल सुरक्षा",
          reverse: false,
        },
        {
          title: "2. किसान प्रशिक्षण",
          description:
            "हम छोटे और सीमांत किसानों को स्थानीय संसाधनों की मदद से टिकाऊ खेती, वानिकी और मत्स्य पालन का प्रशिक्षण देते हैं। गाँवों में प्रदर्शन खेत (डेमो प्लॉट) बनाए जाते हैं ताकि किसान देखकर सीख सकें और अपने खेतों में अपना सकें।",
          img: "/green.png",
          alt: "किसान प्रशिक्षण",
          reverse: true,
        },
        {
          title: "3. तकनीक के माध्यम से विस्तार",
          description:
            "हमने डिजिटल कृषि ऐप और AI मार्गदर्शन विकसित किया है ताकि हर किसान को सरल, टिकाऊ और आधुनिक खेती की जानकारी मिल सके। इससे हजारों किसानों को सही निर्णय लेने और लाखों अन्य किसानों तक पहुँचने की क्षमता मिली है।",
          img: "/scale.png",
          alt: "तकनीक के माध्यम से विस्तार",
          reverse: false,
        },
        {
          title: "4. डिजिटल उपकरण",
          description:
            "नए डिजिटल साधनों और स्थानीय परिस्थितियों के अनुकूल तरीकों के माध्यम से हम किसानों को ऐसी जानकारी और अभ्यास से सशक्त बनाते हैं जो समुदायों को मजबूत करें, खाद्य सुरक्षा बढ़ाएं और प्राकृतिक संतुलन बनाए रखें।",
          img: "/yellow.png",
          alt: "डिजिटल उपकरण",
          reverse: true,
        },
      ]
    : [
        {
          title: "1. Water Security",
          description:
            "We work with communities to hand dig dams for irrigation and fish farming whilst installing wells for clean drinking water and eco-loos for improved sanitation.",
          img: "/water.png",
          alt: "Water Security",
          reverse: false,
        },
        {
          title: "2. Farmer Training",
          description:
            "We educate smallholders in sustainable farming, forestry and fishery through the use of locally available resources. “Demo plots” are created in villages to enable farmers to observe and replicate. Training is supplemented by visits from our farmer trainers who regularly visit communities to offer support and guidance.",
          img: "/green.png",
          alt: "Farmer Training",
          reverse: true,
        },
        {
          title: "3. Scaling Through Technology",
          description:
            "We developed digital farmer tools to give farmers around the world access to best practice in resourceful and sustainable farming. It has put our farming expertise into the hands of thousands of farmers with the potential to reach millions more.",
          img: "/scale.png",
          alt: "Scaling Through Technology",
          reverse: false,
        },
        {
          title: "4. Digital Tools",
          description:
            "Through innovative tools and locally adaptable methods, we empower farmers with knowledge and practices that strengthen communities, improve food security and enhance ecological balance.",
          img: "/yellow.png",
          alt: "Digital Tools",
          reverse: true,
        },
      ];

  return (
    <div className="pt-20">
      {/* Seed to Success */}
      <section className="py-16 px-4 bg-[#fdf6ec] text-center">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">
          {isHindi ? "बीज से सफलता तक" : "From Seed to Success"}
        </h3>
        <div className="flex justify-center items-center gap-4 sm:gap-6 mb-6">
          <img
            src="/left_crop.png"
            alt={isHindi ? "बायाँ पौधा" : "left plant"}
            className="w-10 h-10"
          />
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-red-500">
            {isHindi ? "हमारा प्रभाव" : "Our Impact"}
          </h2>
          <img
            src="/right_crop.png"
            alt={isHindi ? "दायाँ पौधा" : "right plant"}
            className="w-10 h-10"
          />
        </div>
        <p className="max-w-3xl mx-auto text-base sm:text-lg text-gray-700 leading-relaxed">
          {isHindi
            ? "हमने हजारों किसानों और ग्रामीण परिवारों को नए कौशल सीखने और प्रकृति की शक्ति से अपनी ज़मीन को उपजाऊ बनाने में मदद की है, ताकि वे अपने परिवार का भरण-पोषण कर सकें और बच्चों को अच्छी शिक्षा दे सकें।"
            : "We’ve helped thousands of people learn new skills and use the power of nature to nourish their land so they can build homes, feed their families and educate their children."}
        </p>
        <p className="mt-4 text-base sm:text-lg text-gray-700 font-medium">
          {isHindi
            ? "हम हजारों और किसानों की मदद करना चाहते हैं।"
            : "We want to help thousands more."}
        </p>
      </section>

      {/* Blueprint */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-6 max-w-6xl">
          <h3 className="text-center text-lg font-semibold text-gray-800 mb-3">
            {isHindi ? "हमारी कार्ययोजना" : "Our Blueprint"}
          </h3>
          <h2 className="text-center text-3xl sm:text-4xl md:text-5xl font-bold text-red-500 mb-12">
            {isHindi ? "कृषि मित्र की यात्रा" : "KrishiMitra Journey"}
          </h2>

          <div className="space-y-16">
            {blueprintItems.map((item, index) => (
              <div key={index} className="grid md:grid-cols-2 gap-10 items-center">
                <div className={item.reverse ? "order-1 md:order-2" : ""}>
                  <h3 className="text-2xl font-bold text-gray-900 mb-4">{item.title}</h3>
                  <p className="text-gray-700 leading-relaxed mb-4">{item.description}</p>
                  <a href="#top" className="text-red-500 font-semibold hover:underline">
                    {isHindi ? "और जानें" : "Learn more"}
                  </a>
                </div>
                <div className={item.reverse ? "order-2 md:order-1" : ""}>
                  <img src={item.img} alt={item.alt} className="w-full rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
