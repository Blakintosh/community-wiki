(function () {
  var luiDemoPresets = {
    1: {
      xMode: 'left', xLeft: 12, xRight: 48,
      yMode: 'center', yTop: -45, yBottom: 45,
      note: 'Left anchored: offsets are measured from the parent left edge.'
    },
    2: {
      xMode: 'right', xLeft: -60, xRight: -30,
      yMode: 'center', yTop: -45, yBottom: 45,
      note: 'Right anchored: negative offsets pull the child left from the parent right edge.'
    },
    3: {
      xMode: 'center', xLeft: -15, xRight: 15,
      yMode: 'center', yTop: -45, yBottom: 45,
      note: 'Center anchored: matching offsets on either side keep the child centered.'
    },
    4: {
      xMode: 'double', xLeft: 0, xRight: 0,
      yMode: 'double', yTop: 0, yBottom: 0,
      note: 'Double anchored: each edge follows the matching parent edge.'
    },
    5: {
      xMode: 'double', xLeft: 2, xRight: -2,
      yMode: 'double', yTop: 2, yBottom: -2,
      note: 'Double anchored with margins: positive start offsets and negative end offsets inset the child.'
    },
    6: {
      xMode: 'center', xLeft: -20, xRight: 10,
      yMode: 'center', yTop: -45, yBottom: 45,
      note: 'Center anchored with uneven offsets: the child is 5 units left of center.'
    }
  };

  function luiAnchorConfig(mode, firstAnchor, secondAnchor) {
    var customAnchors = [
      luiClamp(luiNumber(firstAnchor, 0), 0, 1),
      luiClamp(luiNumber(secondAnchor, 1), 0, 1)
    ];
    if (mode === 'custom') {
      return {
        anchors: customAnchors,
        args: [luiFormat(customAnchors[0]), luiFormat(customAnchors[1])]
      };
    }
    if (mode === 'right' || mode === 'bottom') return { anchors: [1, 1], args: ['false', 'true'] };
    if (mode === 'center') return { anchors: [0.5, 0.5], args: ['false', 'false'] };
    if (mode === 'double') return { anchors: [0, 1], args: ['true', 'true'] };
    return { anchors: [0, 0], args: ['true', 'false'] };
  }

  function luiNumber(value, fallback) {
    var parsed = parseFloat(value);
    return isFinite(parsed) ? parsed : fallback;
  }

  function luiClamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function luiFormat(value) {
    var rounded = Math.round(value * 100) / 100;
    return String(rounded).replace(/\.00$/, '');
  }

  function luiComputeAxis(parentStart, parentSize, mode, firstOffset, secondOffset, firstAnchor, secondAnchor) {
    var config = luiAnchorConfig(mode, firstAnchor, secondAnchor);
    var start = parentStart + (parentSize * config.anchors[0]) + firstOffset;
    var end = parentStart + (parentSize * config.anchors[1]) + secondOffset;
    return {
      start: start,
      end: end,
      size: end - start,
      anchors: config.anchors,
      args: config.args
    };
  }

  function luiSetMetric(demo, name, value) {
    var el = demo.querySelector('[data-lui-metric="' + name + '"]');
    if (el) el.textContent = typeof value === 'number' ? luiFormat(value) : value;
  }

  function luiControl(demo, name) {
    return demo.querySelector('[data-lui-control="' + name + '"]');
  }

  function luiSetInput(demo, name, value) {
    var input = luiControl(demo, name);
    if (input) input.value = value;
  }

  function luiSetAnchorInputs(demo, axis, anchors, disabled) {
    var first = luiControl(demo, axis + '-anchor-a');
    var second = luiControl(demo, axis + '-anchor-b');
    if (first) {
      first.value = luiFormat(anchors[0]);
      first.disabled = !!disabled;
    }
    if (second) {
      second.value = luiFormat(anchors[1]);
      second.disabled = !!disabled;
    }
  }

  function luiSetMode(demo, axis, mode) {
    demo.querySelectorAll('[data-lui-axis="' + axis + '"] [data-lui-mode]').forEach(function (button) {
      var active = button.getAttribute('data-lui-mode') === mode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    if (mode !== 'custom') {
      luiSetAnchorInputs(demo, axis, luiAnchorConfig(mode).anchors, true);
    } else {
      var first = luiControl(demo, axis + '-anchor-a');
      var second = luiControl(demo, axis + '-anchor-b');
      if (first) first.disabled = false;
      if (second) second.disabled = false;
    }
  }

  function luiPositionElement(el, left, top, width, height, rootWidth, rootHeight) {
    if (!el) return;
    el.style.left = (left / rootWidth * 100) + '%';
    el.style.top = (top / rootHeight * 100) + '%';
    el.style.width = (width / rootWidth * 100) + '%';
    el.style.height = (height / rootHeight * 100) + '%';
  }

  function luiSetAnchorLines(demo, axis, anchors) {
    var first = demo.querySelector('[data-lui-anchor-' + axis + '-a]');
    var second = demo.querySelector('[data-lui-anchor-' + axis + '-b]');
    var samePoint = Math.abs(anchors[0] - anchors[1]) < 0.0001;
    var firstLabel = (axis === 'x' ? 'A ' : 'A ') + luiFormat(anchors[0]);
    var secondLabel = (axis === 'x' ? 'B ' : 'B ') + luiFormat(anchors[1]);
    if (first) {
      first.style.display = '';
      first.setAttribute('data-label', firstLabel);
      first.classList.toggle('is-near-end', anchors[0] > 0.78);
      if (axis === 'x') first.style.left = (anchors[0] * 100) + '%';
      else first.style.top = (anchors[0] * 100) + '%';
    }
    if (second) {
      second.style.display = samePoint ? 'none' : '';
      second.setAttribute('data-label', secondLabel);
      second.classList.toggle('is-near-end', anchors[1] > 0.78);
      if (axis === 'x') second.style.left = (anchors[1] * 100) + '%';
      else second.style.top = (anchors[1] * 100) + '%';
    }
  }

  function luiReadState(demo) {
    var parentLeft = luiNumber(luiControl(demo, 'parent-left').value, 340);
    var parentTop = luiNumber(luiControl(demo, 'parent-top').value, 110);
    var parentWidth = luiClamp(luiNumber(luiControl(demo, 'parent-width').value, 600), 40, 1280);
    var parentHeight = luiClamp(luiNumber(luiControl(demo, 'parent-height').value, 400), 40, 720);
    var xActive = demo.querySelector('[data-lui-axis="x"] .is-active');
    var yActive = demo.querySelector('[data-lui-axis="y"] .is-active');

    return {
      parentLeft: parentLeft,
      parentTop: parentTop,
      parentWidth: parentWidth,
      parentHeight: parentHeight,
      xMode: xActive ? xActive.getAttribute('data-lui-mode') : 'left',
      yMode: yActive ? yActive.getAttribute('data-lui-mode') : 'center',
      xAnchorA: luiClamp(luiNumber(luiControl(demo, 'x-anchor-a').value, 0), 0, 1),
      xAnchorB: luiClamp(luiNumber(luiControl(demo, 'x-anchor-b').value, 0), 0, 1),
      yAnchorA: luiClamp(luiNumber(luiControl(demo, 'y-anchor-a').value, 0.5), 0, 1),
      yAnchorB: luiClamp(luiNumber(luiControl(demo, 'y-anchor-b').value, 0.5), 0, 1),
      xLeft: luiNumber(luiControl(demo, 'x-left').value, 12),
      xRight: luiNumber(luiControl(demo, 'x-right').value, 48),
      yTop: luiNumber(luiControl(demo, 'y-top').value, -45),
      yBottom: luiNumber(luiControl(demo, 'y-bottom').value, 45)
    };
  }

  function luiRenderDemo(demo, note) {
    var rootWidth = 1280;
    var rootHeight = 720;
    var state = luiReadState(demo);
    var parent = demo.querySelector('[data-lui-parent]');
    var child = demo.querySelector('[data-lui-child]');
    var x = luiComputeAxis(state.parentLeft, state.parentWidth, state.xMode, state.xLeft, state.xRight, state.xAnchorA, state.xAnchorB);
    var y = luiComputeAxis(state.parentTop, state.parentHeight, state.yMode, state.yTop, state.yBottom, state.yAnchorA, state.yAnchorB);
    var childWidth = Math.max(0, x.size);
    var childHeight = Math.max(0, y.size);

    luiPositionElement(parent, state.parentLeft, state.parentTop, state.parentWidth, state.parentHeight, rootWidth, rootHeight);

    if (child) {
      child.style.left = ((x.start - state.parentLeft) / state.parentWidth * 100) + '%';
      child.style.top = ((y.start - state.parentTop) / state.parentHeight * 100) + '%';
      child.style.width = (childWidth / state.parentWidth * 100) + '%';
      child.style.height = (childHeight / state.parentHeight * 100) + '%';
      child.classList.toggle('is-invalid', x.size <= 0 || y.size <= 0);
      child.classList.toggle('is-compact', childWidth < 90 || childHeight < 32);
    }

    luiSetAnchorLines(demo, 'x', x.anchors);
    luiSetAnchorLines(demo, 'y', y.anchors);

    luiSetMetric(demo, 'left', x.start);
    luiSetMetric(demo, 'right', x.end);
    luiSetMetric(demo, 'top', y.start);
    luiSetMetric(demo, 'bottom', y.end);
    luiSetMetric(demo, 'width', x.size);
    luiSetMetric(demo, 'height', y.size);
    luiSetMetric(demo, 'x-anchors', luiFormat(x.anchors[0]) + ', ' + luiFormat(x.anchors[1]));
    luiSetMetric(demo, 'y-anchors', luiFormat(y.anchors[0]) + ', ' + luiFormat(y.anchors[1]));

    var xCall = 'setLeftRight(' + x.args[0] + ', ' + x.args[1] + ', ' + luiFormat(state.xLeft) + ', ' + luiFormat(state.xRight) + ')';
    var yCall = 'setTopBottom(' + y.args[0] + ', ' + y.args[1] + ', ' + luiFormat(state.yTop) + ', ' + luiFormat(state.yBottom) + ')';
    var xCallEl = demo.querySelector('[data-lui-call="x"]');
    var yCallEl = demo.querySelector('[data-lui-call="y"]');
    var formulaEl = demo.querySelector('[data-lui-formula]');
    var summaryEl = demo.querySelector('[data-lui-summary]');

    if (xCallEl) xCallEl.textContent = xCall;
    if (yCallEl) yCallEl.textContent = yCall;
    if (summaryEl) {
      summaryEl.textContent = note || (state.xMode === 'custom' || state.yMode === 'custom'
        ? 'Custom mode feeds numeric anchor values directly into the call.'
        : 'Change the anchors or offsets to recalculate the child widget.');
    }
    if (formulaEl) {
      formulaEl.textContent =
        'Parent: left=' + luiFormat(state.parentLeft) + ', top=' + luiFormat(state.parentTop) + ', width=' + luiFormat(state.parentWidth) + ', height=' + luiFormat(state.parentHeight) + '\n' +
        'Anchors: x=(' + luiFormat(x.anchors[0]) + ', ' + luiFormat(x.anchors[1]) + '), y=(' + luiFormat(y.anchors[0]) + ', ' + luiFormat(y.anchors[1]) + ')\n\n' +
        'Left  = ' + luiFormat(state.parentLeft) + ' + (' + luiFormat(state.parentWidth) + ' * ' + luiFormat(x.anchors[0]) + ') + ' + luiFormat(state.xLeft) + ' = ' + luiFormat(x.start) + '\n' +
        'Right = ' + luiFormat(state.parentLeft) + ' + (' + luiFormat(state.parentWidth) + ' * ' + luiFormat(x.anchors[1]) + ') + ' + luiFormat(state.xRight) + ' = ' + luiFormat(x.end) + '\n' +
        'Width = ' + luiFormat(x.end) + ' - ' + luiFormat(x.start) + ' = ' + luiFormat(x.size) + '\n\n' +
        'Top    = ' + luiFormat(state.parentTop) + ' + (' + luiFormat(state.parentHeight) + ' * ' + luiFormat(y.anchors[0]) + ') + ' + luiFormat(state.yTop) + ' = ' + luiFormat(y.start) + '\n' +
        'Bottom = ' + luiFormat(state.parentTop) + ' + (' + luiFormat(state.parentHeight) + ' * ' + luiFormat(y.anchors[1]) + ') + ' + luiFormat(state.yBottom) + ' = ' + luiFormat(y.end) + '\n' +
        'Height = ' + luiFormat(y.end) + ' - ' + luiFormat(y.start) + ' = ' + luiFormat(y.size);
    }
  }

  function luiApplyPreset(demo, presetId) {
    var preset = luiDemoPresets[presetId] || luiDemoPresets[1];
    luiSetMode(demo, 'x', preset.xMode);
    luiSetMode(demo, 'y', preset.yMode);
    luiSetInput(demo, 'x-left', preset.xLeft);
    luiSetInput(demo, 'x-right', preset.xRight);
    luiSetInput(demo, 'y-top', preset.yTop);
    luiSetInput(demo, 'y-bottom', preset.yBottom);

    demo.querySelectorAll('[data-lui-preset]').forEach(function (button) {
      var active = button.getAttribute('data-lui-preset') === String(presetId);
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    luiRenderDemo(demo, preset.note);
  }

  document.querySelectorAll('[data-lui-positioning-demo]').forEach(function (demo) {
    demo.querySelectorAll('[data-lui-axis] [data-lui-mode]').forEach(function (button) {
      button.addEventListener('click', function () {
        var group = button.closest('[data-lui-axis]');
        luiSetMode(demo, group.getAttribute('data-lui-axis'), button.getAttribute('data-lui-mode'));
        demo.querySelectorAll('[data-lui-preset]').forEach(function (presetButton) {
          presetButton.classList.remove('is-active');
          presetButton.setAttribute('aria-pressed', 'false');
        });
        luiRenderDemo(demo);
      });
    });

    demo.querySelectorAll('[data-lui-control]').forEach(function (input) {
      input.addEventListener('input', function () {
        demo.querySelectorAll('[data-lui-preset]').forEach(function (presetButton) {
          presetButton.classList.remove('is-active');
          presetButton.setAttribute('aria-pressed', 'false');
        });
        luiRenderDemo(demo);
      });
    });

    demo.querySelectorAll('[data-lui-preset]').forEach(function (button) {
      button.addEventListener('click', function () {
        luiApplyPreset(demo, button.getAttribute('data-lui-preset'));
      });
    });

    luiApplyPreset(demo, 1);
  });
})();
