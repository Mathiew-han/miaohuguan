Component({
  properties: {
    sitter: {
      type: Object,
      value: {}
    },
    rank: {
      type: Number,
      value: 0
    },
    compact: {
      type: Boolean,
      value: false
    }
  },
  methods: {
    onTapCard() {
      this.triggerEvent("tapcard");
    }
  }
});
