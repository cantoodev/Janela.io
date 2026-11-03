globalThis.addEventListener(
  "push",
  (event) => {
    let payload = {
      title:
        "Janela.io",
      body:
        "Tem novidade esperando por você.",
      url:
        "/",
      tag:
        "janelaio",
    };

    if (
      event.data
    ) {
      try {
        const next =
          event.data.json();

        if (
          next &&
          typeof next ===
            "object"
        ) {
          payload = {
            title:
              typeof next.title ===
              "string"
                ? next.title
                : payload.title,
            body:
              typeof next.body ===
              "string"
                ? next.body
                : payload.body,
            url:
              typeof next.url ===
              "string"
                ? next.url
                : payload.url,
            tag:
              typeof next.tag ===
              "string"
                ? next.tag
                : payload.tag,
          };
        }
      } catch {
        const text =
          event.data.text();

        if (
          text
        ) {
          payload.body =
            text;
        }
      }
    }

    event.waitUntil(
      globalThis.registration
        .showNotification(
          payload.title,
          {
            body:
              payload.body,
            tag:
              payload.tag,
            data: {
              url:
                payload.url,
            },
          },
        ),
    );
  },
);

globalThis.addEventListener(
  "notificationclick",
  (event) => {
    event.notification
      .close();

    const rawTarget =
      event.notification
        .data?.url;

    const target =
      typeof rawTarget ===
      "string"
        ? rawTarget
        : "/";

    const url =
      new URL(
        target,
        globalThis.location
          .origin,
      );

    if (
      url.origin !==
      globalThis.location
        .origin
    ) {
      return;
    }

    event.waitUntil(
      globalThis.clients
        .matchAll({
          type:
            "window",
          includeUncontrolled:
            true,
        })
        .then(
          (
            windowClients,
          ) => {
            for (
              const client of
              windowClients
            ) {
              if (
                "focus" in
                client
              ) {
                client.navigate(
                  url.href,
                );

                return client
                  .focus();
              }
            }

            return globalThis
              .clients
              .openWindow(
                url.href,
              );
          },
        ),
    );
  },
);
