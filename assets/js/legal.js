(function () {
  const updated = {
    en: "18 December 2026",
    zh: "2026 年 12 月 18 日",
    de: "18. Dezember 2026",
  };

  const pages = {
    privacy: {
      en: {
        title: "Privacy policy",
        summary:
          "How this storefront handles design, cart, order and support information, and what changes when live payment and AI services are connected.",
        sections: [
          {
            heading: "1. Current demonstration environment",
            body: [
              "In this runnable frontend version, your language choice, shopping bag, saved designs, demo orders and support messages are stored only in your current browser using localStorage. They are not transmitted to an external server by this build.",
              "Clearing site data or using another browser removes access to those local records. Demo orders are not real purchases and do not create a payment or delivery obligation.",
            ],
          },
          {
            heading: "2. Information used by a live store",
            body: [
              "After production services are connected, the store will need information such as your name, email address, delivery address, order contents, selected size and custom artwork. WordPress and WooCommerce will store account and order records needed to fulfil and support your purchase.",
              "Card data is handled by the configured payment provider rather than stored by the storefront. Stripe and PayPal may process identity, payment and fraud-prevention data under their own privacy policies.",
            ],
          },
          {
            heading: "3. Custom designs, AI services and shipping",
            body: [
              "A custom design, uploaded logo and production notes may be used to prepare artwork, manufacture the garment and provide after-sales support. If an external AI image service is enabled, only the prompt and assets needed for that request should be sent to the configured provider.",
              "Carriers and fulfilment providers receive the delivery details needed to ship an order. Analytics or marketing tools should be enabled only after the operator has configured the required consent and disclosures.",
            ],
          },
          {
            heading: "4. Retention, requests and contact",
            body: [
              "Local demonstration data remains in your browser until you clear it or remove items in the storefront. Production retention periods must be set by the store operator to meet tax, consumer-protection and dispute-handling requirements.",
              "For privacy questions in this demonstration build, contact hello@veloce.example. Before commercial launch, replace this address and add the legal seller name, business address and applicable privacy contact.",
            ],
          },
        ],
      },
      zh: {
        title: "隐私政策",
        summary: "说明本店铺如何处理设计、购物车、订单与客服信息，以及后续接入正式支付和 AI 服务后的变化。",
        sections: [
          {
            heading: "1. 当前演示环境",
            body: [
              "在当前可运行前端版本中，语言选择、购物车、已保存设计、演示订单和客服留言只保存在你当前浏览器的 localStorage 中，本版本不会把这些记录发送到外部服务器。",
              "清除站点数据或更换浏览器后，将无法读取这些本地记录。演示订单不是真实购买，不产生付款或交付义务。",
            ],
          },
          {
            heading: "2. 正式商店需要的信息",
            body: [
              "接入正式服务后，商店为完成订单和服务支持，需要处理姓名、邮箱、收货地址、订单内容、尺码和定制图稿等信息。WordPress 与 WooCommerce 会保存履约所需的账号和订单记录。",
              "银行卡信息由所配置的支付机构处理，店铺本身不保存完整卡号。Stripe、PayPal 等机构可能依据其隐私政策处理身份、付款和反欺诈信息。",
            ],
          },
          {
            heading: "3. 定制设计、AI 服务与配送",
            body: [
              "定制设计、上传的 Logo 和生产备注可能用于图稿确认、成衣生产及售后支持。启用外部 AI 图像服务时，应仅向已配置的服务商发送完成该次生成所必需的提示词和素材。",
              "物流与履约服务商仅接收配送订单所需的信息。统计或营销工具应在经营者完成必要的同意机制和披露后再启用。",
            ],
          },
          {
            heading: "4. 保存期限、权利请求与联系方式",
            body: [
              "演示数据会一直保存在你的浏览器中，直到你主动清除或移除相关项目。正式运营时的保存期限应由店铺经营者根据税务、消费者保护和争议处理要求确定。",
              "本演示版本的隐私问题可联系 hello@veloce.example。正式公开前，应替换该邮箱，并补充实际经营者名称、营业地址及适用的隐私联系人。",
            ],
          },
        ],
      },
      de: {
        title: "Datenschutzerklärung",
        summary:
          "Wie dieser Shop Entwurfs-, Warenkorb-, Bestell- und Supportdaten behandelt und was sich mit Live-Zahlungen und KI-Diensten ändert.",
        sections: [
          {
            heading: "1. Aktuelle Demo-Umgebung",
            body: [
              "In dieser lauffähigen Frontend-Version werden Sprachwahl, Warenkorb, gespeicherte Designs, Demo-Bestellungen und Supportnachrichten ausschließlich im aktuellen Browser über localStorage gespeichert. Diese Version übermittelt die Daten nicht an einen externen Server.",
              "Beim Löschen der Websitedaten oder bei einem Browserwechsel sind diese lokalen Einträge nicht mehr verfügbar. Demo-Bestellungen sind keine echten Käufe und begründen keine Zahlungs- oder Lieferpflicht.",
            ],
          },
          {
            heading: "2. Daten in einem produktiven Shop",
            body: [
              "Nach Anbindung der produktiven Dienste werden für Bestellung und Support Daten wie Name, E-Mail-Adresse, Lieferanschrift, Bestellinhalt, Größe und individuelles Artwork benötigt. WordPress und WooCommerce speichern die zur Abwicklung erforderlichen Konto- und Bestelldaten.",
              "Zahlungsdaten werden vom jeweils konfigurierten Zahlungsanbieter verarbeitet und nicht als vollständige Kartendaten im Shop gespeichert. Stripe und PayPal können Identitäts-, Zahlungs- und Betrugspräventionsdaten nach ihren eigenen Datenschutzbestimmungen verarbeiten.",
            ],
          },
          {
            heading: "3. Individuelle Designs, KI-Dienste und Versand",
            body: [
              "Individuelle Designs, hochgeladene Logos und Produktionsnotizen können zur Artwork-Prüfung, Fertigung und Unterstützung nach dem Kauf verwendet werden. Bei aktiviertem externem KI-Bilderdienst sollten nur die für die jeweilige Anfrage nötigen Eingaben an den konfigurierten Anbieter übermittelt werden.",
              "Versand- und Fulfillment-Dienstleister erhalten die zur Zustellung erforderlichen Lieferdaten. Analyse- oder Marketingwerkzeuge sollten erst nach Einrichtung der nötigen Einwilligungen und Hinweise aktiviert werden.",
            ],
          },
          {
            heading: "4. Speicherdauer, Anfragen und Kontakt",
            body: [
              "Lokale Demodaten bleiben im Browser, bis Sie sie löschen oder Einträge im Shop entfernen. Produktive Aufbewahrungsfristen muss der Betreiber anhand von Steuer-, Verbraucher- und streitbezogenen Pflichten festlegen.",
              "Datenschutzanfragen zu dieser Demo können an hello@veloce.example gerichtet werden. Vor dem kommerziellen Start sind diese Adresse sowie Name, Anschrift und zuständige Kontaktstelle des rechtlichen Betreibers zu ergänzen.",
            ],
          },
        ],
      },
    },
    terms: {
      en: {
        title: "Terms of service",
        summary:
          "The rules for using this storefront, ordering standard or custom cycling apparel and reviewing artwork before production.",
        sections: [
          {
            heading: "1. Demonstration orders",
            body: [
              "This frontend build demonstrates the browsing, checkout and production workflow. Orders placed here are demo records stored in the browser, do not charge a payment method and are not accepted as binding purchase orders.",
              "A binding order begins only after production payment, product availability, delivery details and—where required—final artwork have been confirmed through the live checkout and order-confirmation process.",
            ],
          },
          {
            heading: "2. Products, fit and custom artwork",
            body: [
              "Product images and 3D mockups are digital visualisations. Screen colours, fabric texture, panel alignment and print results can vary slightly from a digital preview. The customer is responsible for checking spelling, names, numbers, logos and artwork rights before approving production.",
              "Custom garments are made to order. Production timing, size tolerances, minimum quantities and approval steps should be shown on the live product page and confirmed in the order record.",
            ],
          },
          {
            heading: "3. Payments, delivery and returns",
            body: [
              "Overseas customer payments are intended to be processed by the configured Stripe or PayPal service. Payment acceptance, currency conversion, taxes and duties follow the checkout and shipping information shown at the time of purchase.",
              "Shipping estimates are not guaranteed delivery dates. Return and cancellation rights, including mandatory consumer rights and exceptions for personalised goods, must be applied under the law that governs the live sale.",
            ],
          },
          {
            heading: "4. Intellectual property and operator details",
            body: [
              "The VELOCE interface, written content and underlying design system belong to their respective rights holders. Uploaded logos and customer artwork remain with their owners; the customer confirms that the store is authorised to use supplied artwork for production.",
              "This is a demonstration policy template. Before public commercial use, the operator must insert the legal seller identity, business address, governing law, dispute process and any mandatory local terms.",
            ],
          },
        ],
      },
      zh: {
        title: "服务条款",
        summary: "说明本店铺的使用规则、标准与定制骑行服下单方式，以及生产前确认图稿的安排。",
        sections: [
          {
            heading: "1. 演示订单",
            body: [
              "当前前端版本用于演示浏览、结算和生产流程。在此提交的订单只是保存在浏览器里的演示记录，不会扣款，也不构成具有约束力的购买订单。",
              "只有通过正式结算和订单确认流程，完成付款、库存、配送信息以及必要的最终图稿确认后，交易才正式成立。",
            ],
          },
          {
            heading: "2. 商品、版型与定制图稿",
            body: [
              "商品图片和 3D 样衣属于数字可视化效果。屏幕颜色、面料质感、裁片对位和印花结果可能与数字预览存在轻微差异。客户应在确认生产前核对文字拼写、姓名、号码、Logo 及图稿权利。",
              "定制服装按单生产。正式商品页和订单记录应明确生产周期、尺码公差、最低数量及图稿确认步骤。",
            ],
          },
          {
            heading: "3. 付款、配送与退货",
            body: [
              "面向海外消费者的网站付款计划通过已配置的 Stripe 或 PayPal 服务处理。付款接受、货币换算、税费和关税以购买时结算页与配送说明为准。",
              "配送时间为预估，不构成保证到货日期。退货和取消权利应按照正式销售所适用的法律执行，包括强制性消费者权利及定制商品的法定例外。",
            ],
          },
          {
            heading: "4. 知识产权与经营者信息",
            body: [
              "VELOCE 界面、文字内容和底层设计系统归各自权利人所有。上传的 Logo 与客户图稿仍归其原权利人；客户应确认店铺已获得为生产目的使用所提供图稿的授权。",
              "本页为演示政策模板。正式公开经营前，经营者必须补充合法主体名称、营业地址、适用法律、争议处理方式及适用的当地强制条款。",
            ],
          },
        ],
      },
      de: {
        title: "Nutzungsbedingungen",
        summary:
          "Regeln für die Nutzung des Shops, Bestellungen von Standard- und Custom-Radsportbekleidung sowie die Artwork-Prüfung vor der Fertigung.",
        sections: [
          {
            heading: "1. Demo-Bestellungen",
            body: [
              "Diese Frontend-Version demonstriert Browsing, Kasse und Produktionsablauf. Hier aufgegebene Bestellungen sind im Browser gespeicherte Demodaten, lösen keine Zahlung aus und werden nicht als verbindliche Kaufverträge angenommen.",
              "Ein verbindlicher Auftrag entsteht erst nach Bestätigung von Zahlung, Verfügbarkeit, Lieferangaben und gegebenenfalls finalem Artwork über den produktiven Checkout und die Bestellbestätigung.",
            ],
          },
          {
            heading: "2. Produkte, Passform und individuelles Artwork",
            body: [
              "Produktbilder und 3D-Mockups sind digitale Darstellungen. Bildschirmfarben, Stoffstruktur, Panel-Ausrichtung und Druckergebnis können leicht vom digitalen Entwurf abweichen. Vor der Produktionsfreigabe muss der Kunde Schreibweise, Namen, Nummern, Logos und Rechte am Artwork prüfen.",
              "Custom-Bekleidung wird auftragsbezogen gefertigt. Produktionszeit, Größentoleranzen, Mindestmengen und Freigabeschritte sind auf der produktiven Produktseite und im Auftrag anzugeben.",
            ],
          },
          {
            heading: "3. Zahlung, Lieferung und Rückgabe",
            body: [
              "Zahlungen internationaler Kunden sollen über den konfigurierten Dienst von Stripe oder PayPal verarbeitet werden. Zahlungsannahme, Währungsumrechnung, Steuern und Abgaben richten sich nach den Angaben in Checkout und Versand zum Zeitpunkt des Kaufs.",
              "Lieferfenster sind Schätzungen und keine garantierten Zustelldaten. Widerrufs- und Rückgaberechte einschließlich zwingender Verbraucherrechte und gesetzlicher Ausnahmen für personalisierte Waren richten sich nach dem auf den Live-Verkauf anwendbaren Recht.",
            ],
          },
          {
            heading: "4. Geistiges Eigentum und Betreiberangaben",
            body: [
              "Oberfläche, Texte und zugrunde liegendes Designsystem von VELOCE gehören den jeweiligen Rechteinhabern. Hochgeladene Logos und Kunden-Artworks verbleiben bei ihren Eigentümern; der Kunde bestätigt, dass der Shop zur Nutzung des bereitgestellten Artworks für die Fertigung berechtigt ist.",
              "Diese Seite ist eine Demo-Vorlage. Vor der öffentlichen kommerziellen Nutzung muss der Betreiber rechtlichen Namen, Geschäftsanschrift, anwendbares Recht, Streitbeilegung und zwingende lokale Bedingungen ergänzen.",
            ],
          },
        ],
      },
    },
    shipping: {
      en: {
        title: "Shipping & returns",
        summary:
          "Estimated dispatch windows for standard and made-to-order jerseys, plus the first steps for a return or damaged-item claim.",
        sections: [
          {
            heading: "1. Dispatch windows",
            body: [
              "Standard, non-custom jerseys currently show an estimated dispatch window of 3–5 business days. Custom designs are made to order and currently show an estimated production window of 4–6 weeks after artwork approval.",
              "These windows are planning estimates and exclude carrier delays, customs inspection, public holidays and requests to change approved artwork. A live store must confirm actual inventory and production capacity before accepting an order.",
            ],
          },
          {
            heading: "2. Delivery, taxes and duties",
            body: [
              "Tracking information should be sent to the email address used at checkout when the parcel leaves the fulfilment point. Delivery estimates begin after dispatch, not after the order is placed.",
              "International orders may be subject to import taxes, customs duties or carrier handling fees. Unless the live checkout states otherwise, these charges are the recipient's responsibility and are not included in the product price or shipping charge.",
            ],
          },
          {
            heading: "3. Returns and personalised products",
            body: [
              "For a return request, contact hello@veloce.example with the order number, the item concerned and clear photographs. Items should not be sent back before return instructions are issued.",
              "Personalised or made-to-order garments may be excluded from ordinary change-of-mind returns where local law permits. This does not remove mandatory remedies for defective, damaged or incorrectly supplied goods.",
            ],
          },
          {
            heading: "4. Wrong, damaged or defective items",
            body: [
              "Report a wrong, damaged or defective item as soon as practical after delivery. Include photographs of the item, packaging label and any visible transit damage so the store can arrange repair, replacement, refund or another remedy required by applicable law.",
              "Nothing in this demonstration page limits rights that cannot be excluded under mandatory consumer law. Final return periods and procedures must be set for the destination market before launch.",
            ],
          },
        ],
      },
      zh: {
        title: "配送与退换",
        summary: "说明标准款与按单定制骑行服的预计发货时间，以及退货或破损问题的最初处理方式。",
        sections: [
          {
            heading: "1. 发货与生产周期",
            body: [
              "当前标准非定制骑行服显示预计 3–5 个工作日内发货。定制设计按单生产，图稿确认后当前预计生产周期为 4–6 周。",
              "以上时间为计划预估，不包含承运商延误、海关查验、公共假期以及确认后修改图稿导致的等待。正式商店在接受订单前应核实实际库存与产能。",
            ],
          },
          {
            heading: "2. 配送、税费与关税",
            body: [
              "包裹离开履约点后，物流信息应发送至下单时填写的邮箱。配送时效从发货后开始计算，而不是从下单时开始计算。",
              "国际订单可能产生进口税、关税或承运商操作费。除正式结算页另有说明外，这些费用由收件人承担，不包含在商品价格或显示的运费中。",
            ],
          },
          {
            heading: "3. 退货与个性化商品",
            body: [
              "如需申请退货，请把订单号、涉及商品和清晰照片发送至 hello@veloce.example。在收到退货指引前，请勿自行寄回商品。",
              "在当地法律允许的范围内，个性化或按单定作服装可能不适用普通无理由退货。但该限制不影响商品存在缺陷、损坏或错发时应承担的法定责任。",
            ],
          },
          {
            heading: "4. 错发、损坏或有缺陷的商品",
            body: [
              "收到商品后如发现错发、损坏或质量问题，请尽快反馈，并提供商品、包装标签和可见运输损伤的照片，以便店铺依据适用法律安排维修、更换、退款或其他补救措施。",
              "本演示页面不限制强制性消费者法律中不可排除的权利。正式上线前，应根据目标市场确定最终退货期限和处理流程。",
            ],
          },
        ],
      },
      de: {
        title: "Versand & Rückgabe",
        summary:
          "Geschätzte Versandzeiten für Standard- und Custom-Trikots sowie die ersten Schritte bei Rückgabe, Schaden oder Mangel.",
        sections: [
          {
            heading: "1. Versand- und Produktionszeiten",
            body: [
              "Für Standard-Trikots ohne Custom-Design werden derzeit voraussichtlich 3–5 Werktage bis zum Versand angezeigt. Custom-Designs werden auftragsbezogen gefertigt; nach Artwork-Freigabe werden derzeit voraussichtlich 4–6 Wochen Produktionszeit angezeigt.",
              "Diese Angaben sind Planungsschätzungen ohne Verspätungen durch Frachtführer, Zollprüfung, Feiertage oder Änderungen bereits freigegebener Artworks. Ein produktiver Shop muss Bestand und Produktionskapazität vor Annahme einer Bestellung bestätigen.",
            ],
          },
          {
            heading: "2. Lieferung, Steuern und Abgaben",
            body: [
              "Nach Übergabe an den Versand soll die Sendungsverfolgung an die im Checkout verwendete E-Mail-Adresse gesendet werden. Lieferfenster beginnen mit dem Versand, nicht mit der Bestellung.",
              "Bei internationalen Bestellungen können Einfuhrsteuern, Zoll oder Bearbeitungsgebühren anfallen. Sofern im produktiven Checkout nicht anders angegeben, trägt der Empfänger diese Kosten; sie sind nicht in Produktpreis oder Versandkosten enthalten.",
            ],
          },
          {
            heading: "3. Rückgabe und personalisierte Produkte",
            body: [
              "Für eine Rückgabeanfrage senden Sie Bestellnummer, betroffenen Artikel und aussagekräftige Fotos an hello@veloce.example. Waren dürfen erst nach Erhalt der Rückgabeanweisung zurückgesendet werden.",
              "Personalisierte oder auftragsbezogen gefertigte Bekleidung kann nach lokalem Recht von einem gewöhnlichen Widerruf wegen Sinnesänderung ausgenommen sein. Zwingende Rechte bei Mangel, Beschädigung oder Falschlieferung bleiben unberührt.",
            ],
          },
          {
            heading: "4. Falschlieferung, Schaden oder Mangel",
            body: [
              "Melden Sie falsch gelieferte, beschädigte oder mangelhafte Waren möglichst bald nach Erhalt. Fügen Sie Fotos von Artikel, Versandetikett und sichtbaren Transportschäden bei, damit der Shop Reparatur, Ersatz, Erstattung oder eine andere gesetzlich erforderliche Abhilfe veranlassen kann.",
              "Diese Demo-Seite schränkt keine Rechte ein, die nach zwingendem Verbraucherrecht nicht ausgeschlossen werden können. Endgültige Rückgabefristen und Verfahren sind vor dem Start für den Zielmarkt festzulegen.",
            ],
          },
        ],
      },
    },
    cookies: {
      en: {
        title: "Cookie & local storage notice",
        summary:
          "What this frontend stores in your browser today and which consent controls should be added before analytics or advertising go live.",
        sections: [
          {
            heading: "1. Storage used by this demo",
            body: [
              "This frontend uses localStorage rather than advertising cookies. It stores your selected language, shopping bag, saved designs, demo order history and support messages so the demonstration continues when you return or refresh the page.",
              "These entries are read only by this site in your browser. They are not used by this build to build a cross-site advertising profile.",
            ],
          },
          {
            heading: "2. Optional technologies in a live store",
            body: [
              "WooCommerce may use session or preference cookies for cart and checkout operation. Payment providers such as Stripe or PayPal can set their own cookies during payment authentication and fraud checks.",
              "Analytics, heat-map, affiliate or advertising tools are not connected in this build. If enabled later, the site should identify each provider, purpose, retention period and consent category before loading non-essential scripts.",
            ],
          },
          {
            heading: "3. Managing your choices",
            body: [
              "You can clear these records through your browser's site-data settings. Removing storage resets the local demo, including cart and demo orders.",
              "Before a commercial launch in regions requiring consent, add a consent banner or preference centre that blocks non-essential tools until the required choice has been recorded. Essential cart and security storage should be described separately from optional analytics or marketing storage.",
            ],
          },
        ],
      },
      zh: {
        title: "Cookie 与本地存储说明",
        summary: "说明当前前端会在浏览器中保存哪些内容，以及正式启用统计或广告工具前应补充哪些同意机制。",
        sections: [
          {
            heading: "1. 本演示使用的存储",
            body: [
              "当前前端主要使用 localStorage，而不是广告 Cookie。它会保存语言选择、购物车、已保存设计、演示订单记录和客服留言，以便刷新或再次访问时继续演示。",
              "这些记录只能由本站在你的浏览器中读取。本版本不会利用它们建立跨站广告画像。",
            ],
          },
          {
            heading: "2. 正式商店可能使用的技术",
            body: [
              "WooCommerce 可能使用会话或偏好 Cookie 来维持购物车和结算流程。Stripe、PayPal 等支付机构可在付款验证和反欺诈过程中设置其自己的 Cookie。",
              "本版本尚未接入统计、热力图、联盟推广或广告工具。后续启用时，应在加载非必要脚本前明确服务商、处理目的、保存期限和同意类别。",
            ],
          },
          {
            heading: "3. 管理你的选择",
            body: [
              "你可以在浏览器站点数据设置中清除这些记录。清除存储后，购物车、演示订单和语言选择等本地演示内容都会重置。",
              "在要求取得同意的地区正式运营前，应增加同意横幅或偏好中心：在记录所需选择前阻止非必要工具运行，并分别说明购物车和安全所必需的技术与可选统计、营销技术。",
            ],
          },
        ],
      },
      de: {
        title: "Cookie- und Local-Storage-Hinweis",
        summary:
          "Was diese Frontend-Version heute im Browser speichert und welche Einwilligungsfunktionen vor Analyse- oder Werbediensten ergänzt werden müssen.",
        sections: [
          {
            heading: "1. Speicher dieser Demo",
            body: [
              "Diese Frontend-Version nutzt localStorage und keine Werbe-Cookies. Gespeichert werden Sprachwahl, Warenkorb, gespeicherte Designs, Demo-Bestellhistorie und Supportnachrichten, damit die Demonstration beim erneuten Aufruf oder Neuladen fortgesetzt werden kann.",
              "Diese Einträge werden nur von dieser Website im jeweiligen Browser gelesen. In dieser Version entsteht daraus kein browserübergreifendes Werbeprofil.",
            ],
          },
          {
            heading: "2. Optionale Technologien im Live-Shop",
            body: [
              "WooCommerce kann Sitzungs- oder Präferenz-Cookies für Warenkorb und Checkout verwenden. Zahlungsanbieter wie Stripe oder PayPal können bei Zahlungsauthentifizierung und Betrugsprüfung eigene Cookies setzen.",
              "Analyse-, Heatmap-, Affiliate- oder Werbewerkzeuge sind in dieser Version nicht verbunden. Werden sie später aktiviert, sind Anbieter, Zweck, Speicherdauer und Einwilligungskategorie vor dem Laden nicht erforderlicher Skripte anzugeben.",
            ],
          },
          {
            heading: "3. Auswahl verwalten",
            body: [
              "Sie können diese Einträge über die Website-Daten-Einstellungen des Browsers löschen. Danach werden lokaler Warenkorb, Demo-Bestellungen, Sprachwahl und weitere Demodaten zurückgesetzt.",
              "Vor einem kommerziellen Start in Regionen mit Einwilligungspflicht ist ein Consent-Banner oder Präferenzzentrum zu ergänzen, das nicht erforderliche Werkzeuge bis zur dokumentierten Auswahl blockiert. Warenkorb- und Sicherheitsspeicher sind getrennt von optionaler Analyse- und Marketingspeicherung zu beschreiben.",
            ],
          },
        ],
      },
    },
  };

  function getPage(pageId, language) {
    const page = pages[pageId];
    if (!page) return null;
    return page[language] || page.en;
  }

  window.VeloceLegal = {
    getPage,
    getUpdated: (language) => updated[language] || updated.en,
    pageIds: Object.keys(pages),
  };
})();
